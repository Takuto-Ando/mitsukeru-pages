import { afterEach, expect, test, vi } from "vitest";
import {
  canAutoDownloadPhotoModel,
  downloadPhotoModel,
  photoModel,
  photoModelCached,
  photoModelDownloadedBytes,
  photoModelDownloading,
  photoModelEvent,
  photoModelProgressEvent,
  readPhotoModel,
} from "../../src/recognition/photoModel";

vi.mock(
  import("../../src/recognition/bioclip-model.json"),
  async (original) => {
    const { default: model } = await original();
    return {
      default: {
        ...model,
        chunks: model.chunks.slice(0, 3),
        bytes: 6,
        sha256:
          "7192385c3c0605de55bb9476ce1d90748190ecb32a8eed7f5207b30cf6a1fe89",
      },
    };
  },
);

afterEach(() => vi.unstubAllGlobals());
const origin = "https://zooketch.test";
const localKey = new URL(photoModel.cachePath, origin).href;
const fullModelBody = Uint8Array.of(1, 2, 3, 4, 5, 6);
const chunkUrls = photoModel.chunks.map(
  (chunk) => new URL(import.meta.env.BASE_URL + chunk, origin).href,
);
const chunks = new Map(
  chunkUrls.map((url, index) => [
    url,
    fullModelBody.slice(2 * index, 2 * index + 2),
  ]),
);

function chunkBody(url: string) {
  const body = chunks.get(url);
  if (!body) throw new Error(`Unexpected model request: ${url}`);
  return body;
}

function mockChunkFetch() {
  const download = vi.fn(async (url: string) => new Response(chunkBody(url)));
  vi.stubGlobal("fetch", download);
  return download;
}

test.each([
  [{ onLine: false }, false],
  [{ onLine: true }, true],
  [{ onLine: true, connection: { saveData: true } }, false],
  [
    { onLine: true, connection: { type: "cellular", effectiveType: "4g" } },
    false,
  ],
  [{ onLine: true, connection: { type: "wifi", effectiveType: "3g" } }, false],
  [{ onLine: true, connection: { type: "wifi", effectiveType: "4g" } }, true],
])(
  "携帯回線・低速回線・節約モードでは大きなモデルを自動取得しない %j",
  (network, expected) => {
    vi.stubGlobal("navigator", network);
    expect(canAutoDownloadPhotoModel()).toBe(expected);
  },
);

function cacheStub() {
  const entries = new Map<string, Response>();
  const cache = {
    match: vi.fn(async (key: string) => entries.get(key)?.clone()),
    put: vi.fn(async (key: string, response: Response) => {
      // Model readiness must wait for CacheStorage to finish reading the body.
      await response.clone().arrayBuffer();
      entries.set(key, response);
    }),
    delete: vi.fn(async (key: string) => entries.delete(key)),
  };
  vi.stubGlobal("caches", { open: vi.fn(async () => cache) });
  vi.stubGlobal("navigator", { onLine: true });
  vi.stubGlobal("window", new EventTarget());
  vi.stubGlobal("location", { origin });
  return cache;
}

test("モデルの途中で画面が変わっても同じ取得を待ち、完了後はキャッシュを再利用する", async () => {
  const cache = cacheStub();
  const ready = vi.fn();
  const progress: number[] = [];
  window.addEventListener(photoModelEvent, ready);
  window.addEventListener(photoModelProgressEvent, () => {
    progress.push(photoModelDownloadedBytes());
  });
  let completeBody!: () => void;
  const download = mockChunkFetch();
  download.mockImplementationOnce(
    async (url) =>
      new Response(
        new ReadableStream<Uint8Array>({
          start(controller) {
            completeBody = () => {
              controller.enqueue(chunkBody(url));
              controller.close();
            };
          },
        }),
        { headers: { "Content-Encoding": "gzip", "Content-Length": "1" } },
      ),
  );
  const first = downloadPhotoModel();
  await vi.waitFor(() => expect(photoModelDownloading()).toBe(true));
  expect(await photoModelCached()).toBe(false);
  expect(downloadPhotoModel()).toBe(first);
  completeBody();
  await first;
  expect(photoModelDownloading()).toBe(false);
  expect(ready).toHaveBeenCalledTimes(1);
  expect(cache.put).toHaveBeenCalledTimes(1);
  expect(await photoModelCached()).toBe(true);

  const stored = await cache.match(localKey);
  expect(new Uint8Array(await stored!.arrayBuffer())).toEqual(fullModelBody);
  expect(stored?.headers.get("Content-Encoding")).toBeNull();
  expect(progress.filter((bytes) => bytes > 0)).toEqual([2, 4, 6]);
  await downloadPhotoModel();
  expect(download.mock.calls).toEqual(
    chunkUrls.map((url) => [
      url,
      expect.objectContaining({ mode: "same-origin", priority: "low" }),
    ]),
  );
});

test("エラーページは保存せず、読み込めないサイズのモデルは無効にする", async () => {
  const cache = cacheStub();
  mockChunkFetch()
    .mockResolvedValueOnce(
      new Response("<html>Unavailable</html>", {
        headers: { "Content-Type": "text/html" },
      }),
    )
    .mockResolvedValueOnce(new Response(Uint8Array.of(1)));
  await expect(downloadPhotoModel()).rejects.toThrow(
    "Species model download failed",
  );
  await expect(readPhotoModel()).rejects.toThrow(
    "Unexpected species model size",
  );
  expect(await photoModelCached()).toBe(false);
  expect(cache.put).not.toHaveBeenCalled();
});

test("同じサイズでも SHA-256 が違うモデルは保存せず、推論側へ渡さない", async () => {
  const cache = cacheStub();
  const ready = vi.fn();
  window.addEventListener(photoModelEvent, ready);
  vi.stubGlobal(
    "fetch",
    vi.fn(async (url: string) => {
      const body = chunkBody(url);
      return new Response(url === chunkUrls[0] ? Uint8Array.of(2, 1) : body);
    }),
  );

  await expect(downloadPhotoModel()).rejects.toThrow(
    "Unexpected species model SHA-256",
  );
  await expect(readPhotoModel()).rejects.toThrow(
    "Unexpected species model SHA-256",
  );
  expect(cache.put).not.toHaveBeenCalled();
  expect(ready).not.toHaveBeenCalled();
  expect(await photoModelCached()).toBe(false);
});

test("旧バージョンのキャッシュと分離し、新しいキャッシュに保存する", async () => {
  const cache = cacheStub();
  const legacy = { match: vi.fn(async () => new Response(fullModelBody)) };
  const open = vi.fn(async (name: string) =>
    name === "zooketch-bioclip-v1" ? legacy : cache,
  );
  vi.stubGlobal("caches", { open });
  const download = mockChunkFetch();

  expect(await photoModelCached()).toBe(false);
  await downloadPhotoModel();
  expect(open).toHaveBeenCalledWith(photoModel.cache);
  expect(open).not.toHaveBeenCalledWith("zooketch-bioclip-v1");
  expect(legacy.match).not.toHaveBeenCalled();
  expect(download).toHaveBeenCalledTimes(chunkUrls.length);
  expect(await photoModelCached()).toBe(true);
});

test("保存が成功を返してもキャッシュから読み出せない場合は完了にせず再取得できる", async () => {
  const cache = cacheStub();
  cache.put.mockResolvedValueOnce(undefined);
  const fetchModel = mockChunkFetch();
  const ready = vi.fn();
  window.addEventListener(photoModelEvent, ready);

  await expect(downloadPhotoModel()).rejects.toThrow();
  expect(ready).not.toHaveBeenCalled();
  await expect(downloadPhotoModel()).resolves.toBeUndefined();
  expect(fetchModel).toHaveBeenCalledTimes(2 * chunkUrls.length);
  expect(await photoModelCached()).toBe(true);
});

test("オフラインでもキャッシュの SHA-256 を検証してからモデルを返す", async () => {
  const cache = cacheStub();
  await cache.put(localKey, new Response(fullModelBody.slice().reverse()));
  const download = vi.fn();
  vi.stubGlobal("navigator", { onLine: false });
  vi.stubGlobal("fetch", download);

  await expect(readPhotoModel()).rejects.toThrow(
    "Unexpected species model SHA-256",
  );
  expect(cache.delete).toHaveBeenCalledWith(localKey);
  await cache.put(localKey, new Response(fullModelBody));
  expect(new Uint8Array(await readPhotoModel())).toEqual(fullModelBody);
  expect(download).not.toHaveBeenCalled();
});

test("200 KB/s 相当で 300 秒を超えてもモデルを取得できる", async () => {
  cacheStub();
  vi.useFakeTimers();
  const transferMs = Math.ceil(87_384_964 / 200_000) * 1000;
  vi.stubGlobal(
    "fetch",
    vi.fn(
      async (url: string) =>
        new Response(
          new ReadableStream<Uint8Array>({
            start(controller) {
              setTimeout(
                () => {
                  controller.enqueue(chunkBody(url));
                  controller.close();
                },
                Math.floor(transferMs / chunkUrls.length),
              );
            },
          }),
        ),
    ),
  );
  try {
    const ready = vi.fn();
    window.addEventListener(photoModelEvent, ready);
    const result = downloadPhotoModel().catch((error: unknown) => error);
    await vi.advanceTimersByTimeAsync(0);
    await vi.advanceTimersByTimeAsync(300_000);
    expect(ready).not.toHaveBeenCalled();
    expect(photoModelDownloading()).toBe(true);
    await vi.advanceTimersByTimeAsync(transferMs - 300_000);
    expect(await result).toBeUndefined();
    expect(ready).toHaveBeenCalledOnce();
    expect(await photoModelCached()).toBe(true);
  } finally {
    vi.useRealTimers();
  }
});

test("ダウンロード用ロックが取れない場合も期限で失敗し、再試行できる", async () => {
  cacheStub();
  vi.useFakeTimers();
  const outcome = vi.fn();
  const request = vi
    .fn()
    .mockImplementationOnce(() => new Promise(() => undefined))
    .mockImplementation(async (_name, _options, callback) => callback());
  vi.stubGlobal("navigator", { onLine: true, locks: { request } });
  mockChunkFetch();
  try {
    void downloadPhotoModel().then(
      () => outcome("success"),
      () => outcome("timeout"),
    );
    await vi.advanceTimersByTimeAsync(599_999);
    expect(outcome).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(1);
    expect(outcome).toHaveBeenCalledWith("timeout");
    await expect(downloadPhotoModel()).resolves.toBeUndefined();
    expect(request).toHaveBeenCalledTimes(2);
  } finally {
    vi.useRealTimers();
  }
});

// --- C2: cache recovery cases (partial / unreadable / evicted / no storage) ---

function recoveryCacheStub() {
  const entries = new Map<
    string,
    { body?: ArrayBuffer; readError?: boolean }
  >();
  const cache = {
    match: vi.fn(async (key: string) => {
      const entry = entries.get(key);
      if (!entry) return undefined;
      return {
        arrayBuffer: async () => {
          if (entry.readError) throw new Error("Cache body unreadable");
          return entry.body!.slice(0);
        },
        clone() {
          return this;
        },
      } as unknown as Response;
    }),
    put: vi.fn(async (key: string, response: Response) => {
      const body = await response.clone().arrayBuffer();
      entries.set(key, { body });
    }),
    delete: vi.fn(async (key: string) => entries.delete(key)),
  };
  vi.stubGlobal("caches", { open: vi.fn(async () => cache) });
  vi.stubGlobal("navigator", { onLine: true });
  vi.stubGlobal("window", new EventTarget());
  vi.stubGlobal("location", { origin });
  return { cache, entries };
}

test("C2: 途中で切れたキャッシュがあっても読み取り時に再取得して使える", async () => {
  const { entries } = recoveryCacheStub();
  entries.set(localKey, { body: new ArrayBuffer(15) });
  const download = mockChunkFetch();

  expect(new Uint8Array(await readPhotoModel())).toEqual(fullModelBody);
  expect(download).toHaveBeenCalledTimes(chunkUrls.length);
  expect(await photoModelCached()).toBe(true);
});

test("F3: 取得済みと判定した途中で切れた写真モデルを初回利用時に修復する", async () => {
  const { cache, entries } = recoveryCacheStub();
  const truncatedModel = new ArrayBuffer(15);
  entries.set(localKey, { body: truncatedModel });
  const download = mockChunkFetch();

  await downloadPhotoModel();
  expect(download).not.toHaveBeenCalled();
  expect(entries.get(localKey)?.body).toBe(truncatedModel);

  expect(new Uint8Array(await readPhotoModel())).toEqual(fullModelBody);
  expect(cache.delete).toHaveBeenCalledWith(localKey);

  expect(new Uint8Array(await readPhotoModel())).toEqual(fullModelBody);
  expect(download).toHaveBeenCalledTimes(chunkUrls.length);
});

test("C2: 本体を読めないキャッシュはオンラインなら捨てて再取得する", async () => {
  const { cache, entries } = recoveryCacheStub();
  entries.set(localKey, { readError: true });
  const download = mockChunkFetch();

  expect(new Uint8Array(await readPhotoModel())).toEqual(fullModelBody);
  expect(download).toHaveBeenCalledTimes(chunkUrls.length);
  expect(cache.delete).toHaveBeenCalledWith(localKey);
});

test("C2: 本体を読めないキャッシュはオフラインでは捨てずに失敗を返す", async () => {
  const { cache, entries } = recoveryCacheStub();
  entries.set(localKey, { readError: true });
  vi.stubGlobal("navigator", { onLine: false });
  const download = mockChunkFetch();

  await expect(readPhotoModel()).rejects.toThrow("Cache body unreadable");
  expect(cache.delete).not.toHaveBeenCalledWith(localKey);
  expect(download).not.toHaveBeenCalled();
  expect(entries.has(localKey)).toBe(true);
});

test("C2: キャッシュが消えていても再取得して読み取れる", async () => {
  recoveryCacheStub();
  const download = mockChunkFetch();

  expect(await photoModelCached()).toBe(false);
  expect(new Uint8Array(await readPhotoModel())).toEqual(fullModelBody);
  expect(download).toHaveBeenCalledTimes(chunkUrls.length);
  expect(await photoModelCached()).toBe(true);
});

test("C2: Cache Storage自体が使えなくても例外で落ちず未保存として扱う", async () => {
  vi.stubGlobal("caches", {
    open: vi.fn(async () => {
      throw new Error("storage unavailable");
    }),
  });
  vi.stubGlobal("navigator", { onLine: true });
  vi.stubGlobal("window", new EventTarget());
  vi.stubGlobal("location", { origin });

  expect(await photoModelCached()).toBe(false);
  await expect(downloadPhotoModel()).rejects.toThrow("storage unavailable");
  await expect(readPhotoModel()).rejects.toThrow("storage unavailable");
});

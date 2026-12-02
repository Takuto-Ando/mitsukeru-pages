import { afterEach, expect, test, vi } from "vitest";
import {
  canAutoDownloadPhotoModel,
  downloadPhotoModel,
  photoModel,
  photoModelCached,
  photoModelDownloading,
  photoModelEvent,
  readPhotoModel,
} from "../../src/recognition/photoModel";

afterEach(() => vi.unstubAllGlobals());
const origin = "https://zooketch.test";
const localKey = new URL(photoModel.cachePath, origin).href;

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
  window.addEventListener(photoModelEvent, ready);
  let completeBody!: () => void;
  const download = vi.fn(
    async () =>
      new Response(
        new ReadableStream<Uint8Array>({
          start(controller) {
            completeBody = () => {
              controller.enqueue(new Uint8Array([1]));
              controller.close();
            };
          },
        }),
      ),
  );
  vi.stubGlobal("fetch", download);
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
  await downloadPhotoModel();
  expect(download).toHaveBeenCalledTimes(1);
  expect(download).toHaveBeenCalledWith(
    photoModel.url,
    expect.objectContaining({ priority: "low" }),
  );
});

test("エラーページは保存せず、読み込めないサイズのモデルは無効にする", async () => {
  const cache = cacheStub();
  const download = vi
    .fn()
    .mockResolvedValueOnce(
      new Response("<html>Unavailable</html>", {
        headers: { "Content-Type": "text/html" },
      }),
    )
    .mockResolvedValueOnce(new Response("Truncated model"));
  vi.stubGlobal("fetch", download);
  await expect(downloadPhotoModel()).rejects.toThrow(
    "Species model download failed",
  );
  expect(cache.put).not.toHaveBeenCalled();
  await expect(readPhotoModel()).rejects.toThrow(
    "Unexpected species model size",
  );
  expect(await photoModelCached()).toBe(false);
  expect(cache.delete).toHaveBeenCalledWith(localKey);
});

test("旧キャッシュは再利用し、壊れたファイルを除去した後だけ再取得する", async () => {
  const cache = cacheStub();
  await cache.put(photoModel.url, new Response("old model"));
  const download = vi.fn(async () => new Response("updated model"));
  vi.stubGlobal("fetch", download);
  await downloadPhotoModel();
  expect(download).not.toHaveBeenCalled();
  await expect(readPhotoModel()).rejects.toThrow(
    "Unexpected species model size",
  );
  await downloadPhotoModel();
  expect(download).toHaveBeenCalledWith(
    photoModel.url,
    expect.objectContaining({ priority: "low" }),
  );
  expect(await (await cache.match(localKey))?.text()).toBe("updated model");
  expect(await cache.match(photoModel.url)).toBeUndefined();
});

test("保存が成功を返してもキャッシュから読み出せない場合は完了にせず再取得できる", async () => {
  const cache = cacheStub();
  cache.put.mockResolvedValueOnce(undefined);
  const fetchModel = vi.fn(async () => new Response("test model"));
  vi.stubGlobal("fetch", fetchModel);
  const ready = vi.fn();
  window.addEventListener(photoModelEvent, ready);

  await expect(downloadPhotoModel()).rejects.toThrow();
  expect(ready).not.toHaveBeenCalled();
  await expect(downloadPhotoModel()).resolves.toBeUndefined();
  expect(fetchModel).toHaveBeenCalledTimes(2);
  expect(await photoModelCached()).toBe(true);
});

test("再取得はキャッシュヒットを待ってからモデルを置き換え、同時の再取得は共有する", async () => {
  const cache = cacheStub();
  await cache.put(localKey, new Response("unusable model"));
  const fetchModel = vi.fn(async () => new Response("replacement model"));
  vi.stubGlobal("fetch", fetchModel);

  const cacheHit = downloadPhotoModel();
  await Promise.all([
    cacheHit,
    downloadPhotoModel({ refresh: true }),
    downloadPhotoModel({ refresh: true }),
  ]);

  expect(fetchModel).toHaveBeenCalledOnce();
  expect(fetchModel).toHaveBeenCalledWith(
    photoModel.url,
    expect.objectContaining({ cache: "reload" }),
  );
  expect(await (await cache.match(localKey))?.text()).toBe("replacement model");
});

test("再取得に失敗しても保存済みモデルを保持する", async () => {
  const cache = cacheStub();
  await cache.put(localKey, new Response("saved model"));
  vi.stubGlobal(
    "fetch",
    vi.fn(async () => new Response(null, { status: 503 })),
  );

  await expect(downloadPhotoModel({ refresh: true })).rejects.toThrow(
    "Species model download failed",
  );
  expect(await (await cache.match(localKey))?.text()).toBe("saved model");
});

test("現在のキャッシュが壊れていても正常な旧キーのモデルをオフラインで読める", async () => {
  const cache = cacheStub();
  const model = new ArrayBuffer(photoModel.bytes);
  cache.match
    .mockResolvedValueOnce(new Response("truncated"))
    .mockResolvedValueOnce({ arrayBuffer: async () => model } as Response);
  const download = vi.fn();
  vi.stubGlobal("navigator", { onLine: false });
  vi.stubGlobal("fetch", download);

  await expect(readPhotoModel()).resolves.toBe(model);
  expect(cache.delete).toHaveBeenCalledWith(localKey);
  expect(download).not.toHaveBeenCalled();
});

test("200 KB/s 相当で 300 秒を超えてもモデルを取得できる", async () => {
  cacheStub();
  vi.useFakeTimers();
  const transferMs = Math.ceil(photoModel.bytes / 200_000) * 1000;
  vi.stubGlobal(
    "fetch",
    vi.fn(
      async () =>
        new Response(
          new ReadableStream<Uint8Array>({
            start(controller) {
              setTimeout(() => {
                controller.enqueue(new Uint8Array([1]));
                controller.close();
              }, transferMs);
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
  vi.stubGlobal(
    "fetch",
    vi.fn(async () => new Response("test model")),
  );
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

const fullModelBody = new ArrayBuffer(photoModel.bytes);
function fullModelResponse() {
  return {
    ok: true,
    headers: new Headers(),
    clone() {
      return this;
    },
    arrayBuffer: async () => fullModelBody,
  } as unknown as Response;
}

test("C2: 途中で切れたキャッシュがあっても読み取り時に再取得して使える", async () => {
  const { entries } = recoveryCacheStub();
  entries.set(localKey, { body: new ArrayBuffer(15) });
  const download = vi.fn(async () => fullModelResponse());
  vi.stubGlobal("fetch", download);

  expect((await readPhotoModel()).byteLength).toBe(photoModel.bytes);
  expect(download).toHaveBeenCalledTimes(1);
  expect(await photoModelCached()).toBe(true);
});

test("F3: 取得済みと判定した途中で切れた写真モデルを初回利用時に修復する", async () => {
  const { cache, entries } = recoveryCacheStub();
  const truncatedModel = new ArrayBuffer(15);
  entries.set(localKey, { body: truncatedModel });
  const download = vi.fn(async () => fullModelResponse());
  vi.stubGlobal("fetch", download);

  await downloadPhotoModel();
  expect(download).not.toHaveBeenCalled();
  expect(entries.get(localKey)?.body).toBe(truncatedModel);

  expect((await readPhotoModel()).byteLength).toBe(photoModel.bytes);
  expect(cache.delete).toHaveBeenCalledWith(localKey);

  expect((await readPhotoModel()).byteLength).toBe(photoModel.bytes);
  expect(download).toHaveBeenCalledTimes(1);
});

test("C2: 本体を読めないキャッシュはオンラインなら捨てて再取得する", async () => {
  const { cache, entries } = recoveryCacheStub();
  entries.set(localKey, { readError: true });
  const download = vi.fn(async () => fullModelResponse());
  vi.stubGlobal("fetch", download);

  expect((await readPhotoModel()).byteLength).toBe(photoModel.bytes);
  expect(download).toHaveBeenCalledTimes(1);
  expect(cache.delete).toHaveBeenCalledWith(localKey);
});

test("C2: 本体を読めないキャッシュはオフラインでは捨てずに失敗を返す", async () => {
  const { cache, entries } = recoveryCacheStub();
  entries.set(localKey, { readError: true });
  vi.stubGlobal("navigator", { onLine: false });
  const download = vi.fn(async () => fullModelResponse());
  vi.stubGlobal("fetch", download);

  await expect(readPhotoModel()).rejects.toThrow("Cache body unreadable");
  expect(cache.delete).not.toHaveBeenCalledWith(localKey);
  expect(download).not.toHaveBeenCalled();
  expect(entries.has(localKey)).toBe(true);
});

test("C2: キャッシュが消えていても再取得して読み取れる", async () => {
  recoveryCacheStub();
  const download = vi.fn(async () => fullModelResponse());
  vi.stubGlobal("fetch", download);

  expect(await photoModelCached()).toBe(false);
  expect((await readPhotoModel()).byteLength).toBe(photoModel.bytes);
  expect(download).toHaveBeenCalledTimes(1);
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

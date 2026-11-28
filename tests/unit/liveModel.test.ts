import { afterEach, expect, test, vi } from "vitest";
import {
  downloadLiveModel,
  liveModelBytes,
  liveModelCached,
  liveModelEvent,
} from "../../src/recognition/liveModel";

afterEach(() => vi.unstubAllGlobals());

test("白枠モデルの保存が反映されなければダウンロード完了にしない", async () => {
  let cached = false;
  const cache = {
    match: vi.fn(async () => (cached ? new Response(new Uint8Array(liveModelBytes)) : undefined)),
    put: vi
      .fn()
      .mockResolvedValueOnce(undefined)
      .mockImplementationOnce(async () => {
        cached = true;
      }),
  };
  vi.stubGlobal("self", { location: { origin: "https://zooketch.test" } });
  vi.stubGlobal("window", new EventTarget());
  vi.stubGlobal("caches", { open: async () => cache });
  const fetchModel = vi.fn(
    async () => new Response(new Uint8Array(liveModelBytes)),
  );
  vi.stubGlobal("fetch", fetchModel);
  const ready = vi.fn();
  window.addEventListener(liveModelEvent, ready);

  await expect(downloadLiveModel()).rejects.toThrow();
  expect(ready).not.toHaveBeenCalled();
  await expect(downloadLiveModel()).resolves.toBeUndefined();
  expect(await liveModelCached()).toBe(true);
  expect(fetchModel).toHaveBeenCalledTimes(2);
});

// --- C2: cache recovery cases (partial / evicted / no storage) ---
import { readLiveModel } from "../../src/recognition/liveModel";

const liveOrigin = "https://zooketch.test";
const liveKey = new URL(
  import.meta.env.BASE_URL + "models/yolox-nano-coco-0.1.1rc0.onnx",
  liveOrigin,
).href;

function liveRecoveryCacheStub() {
  const entries = new Map<string, ArrayBuffer>();
  const cache = {
    match: vi.fn(async (key: string) => {
      const body = entries.get(key);
      return body ? new Response(body.slice(0)) : undefined;
    }),
    put: vi.fn(async (key: string, response: Response) => {
      entries.set(key, await response.arrayBuffer());
    }),
    delete: vi.fn(async (key: string) => entries.delete(key)),
  };
  vi.stubGlobal("self", { location: { origin: liveOrigin } });
  vi.stubGlobal("window", new EventTarget());
  vi.stubGlobal("caches", { open: vi.fn(async () => cache) });
  return { cache, entries };
}

test("C2: 途中で切れた白枠モデルは保存済みとして扱わない", async () => {
  const { entries } = liveRecoveryCacheStub();
  entries.set(liveKey, new ArrayBuffer(100));

  expect(await liveModelCached()).toBe(false);
  expect(entries.has(liveKey)).toBe(false);
});

test("C2: 途中で切れた白枠モデルはダウンロードし直して読み取れる", async () => {
  const { entries } = liveRecoveryCacheStub();
  entries.set(liveKey, new ArrayBuffer(100));
  const fetchModel = vi.fn(
    async () => new Response(new Uint8Array(liveModelBytes)),
  );
  vi.stubGlobal("fetch", fetchModel);

  await downloadLiveModel();
  expect(fetchModel).toHaveBeenCalledTimes(1);
  expect(await liveModelCached()).toBe(true);
  expect((await readLiveModel()).byteLength).toBe(liveModelBytes);
});

test("C2: 途中で切れた白枠モデルを読み取ると除去して失敗を返す", async () => {
  const { entries } = liveRecoveryCacheStub();
  entries.set(liveKey, new ArrayBuffer(100));

  await expect(readLiveModel()).rejects.toThrow();
  expect(entries.has(liveKey)).toBe(false);
});

test("C2: キャッシュが消えていてもダウンロードすれば読み取れる", async () => {
  liveRecoveryCacheStub();
  const fetchModel = vi.fn(
    async () => new Response(new Uint8Array(liveModelBytes)),
  );
  vi.stubGlobal("fetch", fetchModel);

  expect(await liveModelCached()).toBe(false);
  await downloadLiveModel();
  expect((await readLiveModel()).byteLength).toBe(liveModelBytes);
});

test("C2: Cache Storage自体が使えなくても未保存として扱い、取得は失敗を返す", async () => {
  vi.stubGlobal("self", { location: { origin: liveOrigin } });
  vi.stubGlobal("window", new EventTarget());
  vi.stubGlobal("caches", {
    open: vi.fn(async () => {
      throw new Error("storage unavailable");
    }),
  });

  expect(await liveModelCached()).toBe(false);
  await expect(downloadLiveModel()).rejects.toThrow("storage unavailable");
});

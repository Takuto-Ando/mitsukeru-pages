import { afterEach, expect, test, vi } from "vitest";
import type { DetectionRequest } from "../../src/recognition/live.worker";
import { liveModelBytes } from "../../src/recognition/liveModel";

const createSession = vi.hoisted(() =>
  vi.fn(async () => ({ release: async () => {} })),
);

vi.mock("onnxruntime-web/wasm", () => ({
  env: { wasm: {} },
  InferenceSession: { create: createSession },
  Tensor: class {},
}));

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

test("白枠Workerはキャッシュの一時障害を再試行し、正常なモデルを1回だけ読む", async () => {
  vi.useFakeTimers();
  const model = new ArrayBuffer(liveModelBytes);
  const readBody = vi.fn(async () => model);
  const dropEntry = vi.fn(async () => true);
  const cache = {
    match: vi
      .fn(async (): Promise<Pick<Response, "arrayBuffer"> | undefined> => ({
        arrayBuffer: readBody,
      }))
      .mockResolvedValueOnce(undefined)
      .mockResolvedValueOnce(new Response("truncated")),
    delete: dropEntry,
  };
  const open = vi
    .fn(async () => cache)
    .mockRejectedValueOnce(new Error("storage unavailable"));
  const worker = {
    location: { origin: "https://zooketch.test" },
    onmessage: undefined as
      ((event: MessageEvent<DetectionRequest>) => Promise<void>) | undefined,
  };
  const reply = vi.fn();
  vi.stubGlobal("self", worker);
  vi.stubGlobal("caches", { open });
  vi.stubGlobal("postMessage", reply);
  await import("../../src/recognition/live.worker");

  const preparation = worker.onmessage!(
    new MessageEvent("message", { data: { type: "prepare" } }),
  );
  await vi.advanceTimersByTimeAsync(749);
  expect(reply).not.toHaveBeenCalled();
  expect(dropEntry).toHaveBeenCalledOnce();
  await vi.advanceTimersByTimeAsync(1);
  await preparation;

  expect(readBody).toHaveBeenCalledOnce();
  expect(open).toHaveBeenCalledTimes(4);
  expect(createSession).toHaveBeenLastCalledWith(model, {
    executionProviders: ["wasm"],
  });
  expect(reply).toHaveBeenCalledExactlyOnceWith({ type: "ready" });
});

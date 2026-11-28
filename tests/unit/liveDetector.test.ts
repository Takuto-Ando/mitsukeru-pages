import { afterEach, beforeEach, expect, test, vi } from "vitest";
import {
  acquireLiveDetector,
  discardLiveDetector,
  prepareLiveDetector,
  releaseLiveDetector,
  unloadLiveDetector,
} from "../../src/recognition/liveDetector";

class WorkerDouble extends EventTarget {
  static instances: WorkerDouble[] = [];
  terminate = vi.fn();
  postMessage = vi.fn();

  constructor() {
    super();
    WorkerDouble.instances.push(this);
  }

  respond(type: string) {
    this.dispatchEvent(new MessageEvent("message", { data: { type } }));
  }
}

beforeEach(() => {
  WorkerDouble.instances = [];
  vi.useFakeTimers();
  vi.stubGlobal("Worker", WorkerDouble);
});

afterEach(() => {
  unloadLiveDetector();
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

test("prepareを繰り返してもWorkerは1つだけで、セッションを使い回す", async () => {
  const first = prepareLiveDetector();
  const second = prepareLiveDetector();
  expect(WorkerDouble.instances).toHaveLength(1);
  const [worker] = WorkerDouble.instances;
  expect(worker.postMessage).toHaveBeenCalledTimes(1);
  expect(worker.postMessage).toHaveBeenCalledWith({ type: "prepare" });
  worker.respond("ready");
  await expect(first).resolves.toBe(worker);
  await expect(second).resolves.toBe(worker);

  await expect(prepareLiveDetector()).resolves.toBe(worker);
  expect(WorkerDouble.instances).toHaveLength(1);
  expect(worker.postMessage).toHaveBeenCalledTimes(1);
});

test("解放後はアイドル時間が過ぎてから破棄され、次回は作り直す", async () => {
  const acquiring = acquireLiveDetector();
  const [worker] = WorkerDouble.instances;
  worker.respond("ready");
  const { token } = await acquiring;

  releaseLiveDetector(token);
  await vi.advanceTimersByTimeAsync(29_999);
  expect(worker.terminate).not.toHaveBeenCalled();
  await vi.advanceTimersByTimeAsync(1);
  expect(worker.terminate).toHaveBeenCalledOnce();

  const reacquiring = acquireLiveDetector();
  expect(WorkerDouble.instances).toHaveLength(2);
  WorkerDouble.instances[1].respond("ready");
  await reacquiring;
});

test("アイドル時間内に再取得すれば温かいWorkerを維持する", async () => {
  const acquiring = acquireLiveDetector();
  const [worker] = WorkerDouble.instances;
  worker.respond("ready");
  const { token } = await acquiring;

  releaseLiveDetector(token);
  await vi.advanceTimersByTimeAsync(15_000);
  const reacquiring = acquireLiveDetector();
  await vi.advanceTimersByTimeAsync(60_000);
  expect(worker.terminate).not.toHaveBeenCalled();
  const again = await reacquiring;
  expect(again.worker).toBe(worker);
  releaseLiveDetector(again.token);
});

test("古いトークンの解放では使用中のWorkerを破棄しない", async () => {
  const first = acquireLiveDetector();
  const [worker] = WorkerDouble.instances;
  worker.respond("ready");
  const firstHold = await first;
  const secondHold = await acquireLiveDetector();
  expect(secondHold.worker).toBe(worker);
  expect(secondHold.token).not.toBe(firstHold.token);

  // The replaced session ends late; its release must not unload the
  // worker the current session is using.
  releaseLiveDetector(firstHold.token);
  await vi.advanceTimersByTimeAsync(60_000);
  expect(worker.terminate).not.toHaveBeenCalled();

  releaseLiveDetector(secondHold.token);
  await vi.advanceTimersByTimeAsync(30_000);
  expect(worker.terminate).toHaveBeenCalledOnce();
});

test("準備に失敗したら次回は新しいWorkerでやり直せる", async () => {
  const failing = prepareLiveDetector();
  const [worker] = WorkerDouble.instances;
  worker.respond("error");
  await expect(failing).rejects.toThrow();
  expect(worker.terminate).toHaveBeenCalledOnce();

  const retry = prepareLiveDetector();
  expect(WorkerDouble.instances).toHaveLength(2);
  WorkerDouble.instances[1].respond("ready");
  await expect(retry).resolves.toBe(WorkerDouble.instances[1]);
});

test("壊れたWorkerを破棄したら次回は作り直す", async () => {
  const acquiring = acquireLiveDetector();
  const [worker] = WorkerDouble.instances;
  worker.respond("ready");
  await acquiring;

  discardLiveDetector(worker as unknown as Worker);
  expect(worker.terminate).toHaveBeenCalledOnce();

  const reacquiring = acquireLiveDetector();
  expect(WorkerDouble.instances).toHaveLength(2);
  WorkerDouble.instances[1].respond("ready");
  await reacquiring;
});

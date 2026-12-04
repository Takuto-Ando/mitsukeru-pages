import { afterEach, beforeEach, expect, test, vi } from "vitest";
import {
  speciesRecognizer,
  type SpeciesResult,
} from "../../src/recognition/species";

class WorkerDouble {
  static instances: WorkerDouble[] = [];
  onmessage?: (event: {
    data: { type: string; result: SpeciesResult };
  }) => void;
  onerror?: () => void;
  terminate = vi.fn();
  postMessage = vi.fn();

  constructor() {
    WorkerDouble.instances.push(this);
  }

  respond(result: SpeciesResult) {
    this.onmessage?.({ data: { type: "result", result } });
  }

  fail() {
    this.onerror?.();
  }
}

beforeEach(() => {
  WorkerDouble.instances = [];
  vi.useFakeTimers();
  vi.stubGlobal("Worker", WorkerDouble);
  vi.stubGlobal(
    "document",
    Object.assign(new EventTarget(), { hidden: false }),
  );
  vi.stubGlobal("window", new EventTarget());
});

afterEach(() => {
  speciesRecognizer.cancel();
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

test("応答のないライブ推論を打ち切り、次のワーカーで再開できる", async () => {
  const prepare = speciesRecognizer.prepare();
  const [stalled] = WorkerDouble.instances;
  stalled.respond({ status: "ready" });
  await prepare;

  const live = speciesRecognizer.recognize(
    new Blob(),
    undefined,
    "crop",
    15_000,
  );
  await vi.advanceTimersByTimeAsync(15_000);
  await expect(live).resolves.toMatchObject({ status: "unavailable" });
  expect(stalled.terminate).toHaveBeenCalledOnce();
  expect(speciesRecognizer.isBusy()).toBe(false);

  const retry = speciesRecognizer.prepare();
  const replacement = WorkerDouble.instances[1];
  stalled.respond({ status: "unavailable", reason: "古い応答" });
  expect(speciesRecognizer.isBusy()).toBe(true);
  replacement.respond({ status: "ready" });
  await expect(retry).resolves.toEqual({ status: "ready" });
});

test("通常の写真とモデル準備にはライブ推論だけの短い上限を使わない", async () => {
  const prepare = speciesRecognizer.prepare();
  const [worker] = WorkerDouble.instances;
  await vi.advanceTimersByTimeAsync(15_000);
  expect(speciesRecognizer.isBusy()).toBe(true);
  worker.respond({ status: "ready" });
  await prepare;

  const photo = speciesRecognizer.recognize("data:image/jpeg;base64,");
  await vi.advanceTimersByTimeAsync(15_000);
  expect(speciesRecognizer.isBusy()).toBe(true);
  worker.respond({ status: "unknown", reason: "候補なし" });
  await expect(photo).resolves.toMatchObject({ status: "unknown" });
  expect(worker.terminate).not.toHaveBeenCalled();
});

test("C2: ワーカーが異常終了しても次のワーカーで準備し直せる", async () => {
  const prepare = speciesRecognizer.prepare();
  const [failed] = WorkerDouble.instances;
  failed.fail();
  await expect(prepare).resolves.toMatchObject({ status: "unavailable" });
  expect(failed.terminate).toHaveBeenCalledOnce();

  const retry = speciesRecognizer.prepare();
  const replacement = WorkerDouble.instances[1];
  expect(replacement).toBeDefined();
  replacement.respond({ status: "ready" });
  await expect(retry).resolves.toEqual({ status: "ready" });
});

test("E3: 推論の実行中に keepWarm するとワーカーを壊さず、完了後に温存タイマーが働く", async () => {
  const prepare = speciesRecognizer.prepare();
  const [worker] = WorkerDouble.instances;
  worker.respond({ status: "ready" });
  await prepare;

  const live = speciesRecognizer.recognize(
    new Blob(),
    undefined,
    "crop",
    15_000,
  );
  expect(speciesRecognizer.isBusy()).toBe(true);
  // The capture handoff used to fail here and destroy the warm session.
  expect(speciesRecognizer.keepWarm()).toBe(true);
  expect(worker.terminate).not.toHaveBeenCalled();

  worker.respond({ status: "unknown", reason: "候補なし" });
  await expect(live).resolves.toMatchObject({ status: "unknown" });
  expect(worker.terminate).not.toHaveBeenCalled();

  // The armed idle unload still releases the worker afterwards.
  await vi.advanceTimersByTimeAsync(8_000);
  expect(worker.terminate).toHaveBeenCalledOnce();
  expect(speciesRecognizer.isReady()).toBe(false);
});

test("写真確認はライブ推論の完了直後に同じワーカーを使える", async () => {
  vi.setSystemTime(new Date(2026, 11, 6));
  const prepare = speciesRecognizer.prepare();
  const [worker] = WorkerDouble.instances;
  worker.respond({ status: "ready" });
  await prepare;
  const live = speciesRecognizer.recognize(
    new Blob(),
    undefined,
    "crop",
    15_000,
  );
  const photo = new Blob();
  const review = speciesRecognizer
    .waitForIdle(4_000)
    .then(() => speciesRecognizer.recognize(photo));

  await vi.advanceTimersByTimeAsync(137);
  expect(worker.postMessage).toHaveBeenCalledTimes(2);
  worker.respond({ status: "unknown", reason: "候補なし" });
  await vi.advanceTimersByTimeAsync(0);
  expect(worker.postMessage).toHaveBeenCalledTimes(3);
  expect(worker.postMessage).toHaveBeenLastCalledWith({
    photo,
    fit: undefined,
    savannaOnly: false,
  });
  expect(worker.terminate).not.toHaveBeenCalled();
  worker.respond({ status: "unknown", reason: "候補なし" });
  await expect(live).resolves.toMatchObject({ status: "unknown" });
  await expect(review).resolves.toMatchObject({ status: "unknown" });
  expect(vi.getTimerCount()).toBe(0);
});

test("同じ認識ワーカーで端末の12月6日0時から全候補に戻す", async () => {
  vi.setSystemTime(new Date(2026, 11, 5, 23, 59, 59, 999));
  const photo = new Blob();
  const scoped = speciesRecognizer.recognize(photo);
  const [worker] = WorkerDouble.instances;
  expect(worker.postMessage).toHaveBeenLastCalledWith({
    photo,
    fit: undefined,
    savannaOnly: true,
  });
  worker.respond({ status: "unknown", reason: "候補なし" });
  await scoped;

  vi.setSystemTime(new Date(2026, 11, 6));
  const full = speciesRecognizer.recognize(photo);
  expect(WorkerDouble.instances).toEqual([worker]);
  expect(worker.postMessage).toHaveBeenLastCalledWith({
    photo,
    fit: undefined,
    savannaOnly: false,
  });
  worker.respond({ status: "unknown", reason: "候補なし" });
  await full;
});

test("モデル準備中に撮影しても、同じ準備とワーカーを引き継ぐ", async () => {
  const camera = speciesRecognizer.prepare();
  const [worker] = WorkerDouble.instances;
  expect(speciesRecognizer.keepWarm()).toBe(true);
  const review = speciesRecognizer.prepare();
  expect(review).toBe(camera);
  expect(worker.postMessage).toHaveBeenCalledOnce();

  worker.respond({ status: "ready" });
  await expect(review).resolves.toEqual({ status: "ready" });
  const photo = speciesRecognizer.recognize("data:image/jpeg;base64,");
  worker.respond({ status: "unknown", reason: "候補なし" });
  await expect(photo).resolves.toMatchObject({ status: "unknown" });
  await vi.advanceTimersByTimeAsync(8_000);
  expect(worker.terminate).not.toHaveBeenCalled();
  expect(WorkerDouble.instances).toEqual([worker]);
  expect(vi.getTimerCount()).toBe(0);
});

test("ライブ推論が続いていても写真確認の引き継ぎ待ちは4秒で終わる", async () => {
  const prepare = speciesRecognizer.prepare();
  const [worker] = WorkerDouble.instances;
  worker.respond({ status: "ready" });
  await prepare;
  const live = speciesRecognizer.recognize(
    new Blob(),
    undefined,
    "crop",
    15_000,
  );
  const idle = vi.fn();
  const wait = speciesRecognizer.waitForIdle(4_000).then(idle);

  await vi.advanceTimersByTimeAsync(3_999);
  expect(idle).not.toHaveBeenCalled();
  await vi.advanceTimersByTimeAsync(1);
  await wait;
  expect(idle).toHaveBeenCalledOnce();
  expect(speciesRecognizer.isBusy()).toBe(true);
  expect(worker.terminate).not.toHaveBeenCalled();
  speciesRecognizer.cancel();
  await expect(live).resolves.toMatchObject({ status: "unavailable" });
});

import type { PhotoReferenceSuggestion, SpeciesRecognition } from "./contracts";
import type { Candidate } from "./labels";
import { savannaRecognitionActive } from "./savannaScope";
export type SpeciesImageFit = "crop" | "contain";
export type SpeciesPhoto = string | Blob;
export type SpeciesResult =
  | { status: "ready" }
  | {
      status: "candidates";
      candidates: Candidate[];
      recognition?: SpeciesRecognition;
    }
  | {
      status: "unknown";
      reason: string;
      referenceSuggestion?: PhotoReferenceSuggestion;
    }
  | { status: "unavailable"; reason: string };
export interface SpeciesRecognizer {
  recognize(
    photo: SpeciesPhoto,
    progress?: (text: string) => void,
    fit?: SpeciesImageFit,
    timeoutMs?: number,
  ): Promise<SpeciesResult>;
  prepare(progress?: (text: string) => void): Promise<SpeciesResult>;
  isReady(): boolean;
  isBusy(): boolean;
  waitForIdle(timeoutMs: number): Promise<void>;
  keepWarm(): boolean;
  release(): void;
  unload(): void;
  cancel(): void;
}
let ready = false;
let preparation: Promise<SpeciesResult> | undefined;
let idleWarmTimer: ReturnType<typeof setTimeout> | undefined;
let warmAfterFinish = false;
let worker: Worker | undefined,
  finish: ((r: SpeciesResult) => void) | undefined;
let activeRequest: Promise<SpeciesResult> | undefined;
const modelRequestTimeout = 180_000;
const stopInBackground = () => {
  if (document.hidden) cancel();
};
function stopWorker() {
  clearTimeout(idleWarmTimer);
  warmAfterFinish = false;
  worker?.terminate();
  worker = undefined;
  ready = false;
  document.removeEventListener("visibilitychange", stopInBackground);
  window.removeEventListener("pagehide", cancel);
}
function failRequest(reason: string) {
  stopWorker();
  finish?.({ status: "unavailable", reason });
}
function cancel() {
  failRequest("候補の検索を中止しました。手動でも選べます。");
}
export const speciesRecognizer: SpeciesRecognizer = {
  cancel,
  isReady: () => ready,
  isBusy: () => !!finish,
  waitForIdle: async (timeoutMs) => {
    if (!activeRequest) return;
    let timer: ReturnType<typeof setTimeout> | undefined;
    try {
      await Promise.race([
        activeRequest,
        new Promise<void>((resolve) => {
          timer = setTimeout(resolve, timeoutMs);
        }),
      ]);
    } finally {
      clearTimeout(timer);
    }
  },
  keepWarm: () => {
    if (!ready && !preparation) return false;
    if (finish) {
      // A capture can hand off while a live view or model setup is running.
      // Cancelling it would destroy the session (the only way to stop a
      // WASM inference is to terminate the worker), so keep the worker
      // and arm the idle unload for when the request settles instead.
      // The photo review then reuses the warm session instead of
      // paying a full prepare again.
      warmAfterFinish = true;
      return true;
    }
    clearTimeout(idleWarmTimer);
    idleWarmTimer = setTimeout(() => speciesRecognizer.unload(), 8_000);
    return true;
  },
  release: () => {
    if (finish) cancel();
  },
  unload: () => {
    if (finish) return;
    stopWorker();
  },
  prepare: (progress) => {
    if (ready) return Promise.resolve({ status: "ready" });
    if (preparation) return preparation;
    if (finish)
      return Promise.resolve({
        status: "unavailable",
        reason: "別の写真を確認中です。",
      });
    preparation = run(undefined, progress)
      .then((result) => {
        if (result.status === "ready") {
          clearTimeout(idleWarmTimer);
          idleWarmTimer = setTimeout(() => speciesRecognizer.unload(), 45_000);
        }
        return result;
      })
      .finally(() => {
        preparation = undefined;
      });
    return preparation;
  },
  recognize: (photo, progress, fit, timeoutMs) =>
    run(photo, progress, fit, timeoutMs),
};
async function run(
  photo?: SpeciesPhoto,
  progress?: (text: string) => void,
  fit?: SpeciesImageFit,
  timeoutMs = modelRequestTimeout,
): Promise<SpeciesResult> {
  if (typeof photo === "string" && !photo.startsWith("data:image/"))
    return { status: "unavailable", reason: "撮影した写真がありません。" };
  if (typeof Worker === "undefined")
    return {
      status: "unavailable",
      reason: "この環境では簡易AIを利用できません。",
    };
  if (finish)
    return { status: "unavailable", reason: "別の写真を確認中です。" };
  if (document.hidden)
    return {
      status: "unavailable",
      reason: "候補の検索を中止しました。手動でも選べます。",
    };
  if (photo) clearTimeout(idleWarmTimer);
  // Live callers can recover a stalled warm inference sooner, while loading
  // the model and identifying a still photo keep their existing budget.
  const requestTimeout = ready && photo ? timeoutMs : modelRequestTimeout;
  const request = new Promise<SpeciesResult>((resolve) => {
    const timer = setTimeout(() => {
      failRequest("動物の識別に時間がかかっています。");
    }, requestTimeout);
    finish = (r) => {
      clearTimeout(timer);
      finish = undefined;
      activeRequest = undefined;
      resolve(r);
      if (warmAfterFinish) {
        warmAfterFinish = false;
        clearTimeout(idleWarmTimer);
        idleWarmTimer = setTimeout(() => speciesRecognizer.unload(), 8_000);
      }
    };
    try {
      if (!worker) {
        worker = new Worker(new URL("./species.worker.ts", import.meta.url), {
          type: "module",
          name: "zooketch-species-recognition",
        });
        document.addEventListener("visibilitychange", stopInBackground);
        window.addEventListener("pagehide", cancel);
      }
      const requestWorker = worker;
      requestWorker.onmessage = (e) => {
        if (worker !== requestWorker) return;
        if (e.data.type === "progress") progress?.(e.data.text);
        else if (e.data.type === "result") {
          if (e.data.result.status === "unavailable") stopWorker();
          else ready = true;
          finish?.(e.data.result);
        }
      };
      const workerFailed = () => {
        if (worker !== requestWorker) return;
        failRequest("簡易AIが停止しました。手動で選んでください。");
      };
      requestWorker.onerror = workerFailed;
      requestWorker.onmessageerror = workerFailed;
      requestWorker.postMessage({
        photo,
        fit,
        savannaOnly: !!photo && savannaRecognitionActive(),
      });
    } catch {
      cancel();
    }
  });
  if (finish) activeRequest = request;
  return request;
}

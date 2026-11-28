// B2: one shared owner for the live-detection worker and its ONNX session.
//
// Decomposition measurement (b2-work/decompose-before.json) showed that a
// fresh worker's prepare is almost entirely InferenceSession.create
// (median 212 ms of the 217 ms prepare), and that ~190 ms of that is the
// one-time WASM backend start-up: creating a second session in the same
// worker costs only ~20 ms, while a fresh worker always pays the full
// amount again (the compiled module is not shared across workers), with
// the tail reaching ~400 ms under CPU contention. Reading the model bytes
// from Cache Storage is ~4 ms and the worker spawn ~11 ms, so neither is
// worth optimizing. The only effective lever is to pay the backend
// start-up once and reuse the session: this module keeps the worker alive
// across detection sessions (camera open/close, visibility returns) and
// lets preload warm it before the camera is opened.

// Keep a warmed session for this long after its last use, then terminate
// the worker so an unused page does not hold the WASM memory indefinitely.
const IDLE_UNLOAD_MS = 30_000;

let worker: Worker | undefined;
let preparation: Promise<Worker> | undefined;
let latestToken = 0;
let activeToken = 0;
let idleTimer: ReturnType<typeof setTimeout> | undefined;

function clearIdleTimer() {
  if (idleTimer !== undefined) clearTimeout(idleTimer);
  idleTimer = undefined;
}

function scheduleIdleUnload() {
  clearIdleTimer();
  if (activeToken !== 0 || !worker) return;
  idleTimer = setTimeout(() => unloadLiveDetector(), IDLE_UNLOAD_MS);
}

function startWorker(): Promise<Worker> {
  const created = new Worker(new URL("./live.worker.ts", import.meta.url), {
    type: "module",
    name: "zooketch-live-detection",
  });
  worker = created;
  preparation = new Promise<Worker>((resolve, reject) => {
    const cleanup = () => {
      created.removeEventListener("message", onMessage);
      created.removeEventListener("error", onError);
    };
    const fail = (error: Error) => {
      cleanup();
      if (worker === created) {
        worker = undefined;
        preparation = undefined;
        activeToken = 0;
      }
      created.terminate();
      reject(error);
    };
    const onMessage = ({ data }: MessageEvent<{ type: string }>) => {
      if (data.type === "ready") {
        cleanup();
        scheduleIdleUnload();
        resolve(created);
      } else if (data.type === "error") {
        fail(new Error("Live detector preparation failed"));
      }
    };
    const onError = () => fail(new Error("Live detector worker failed"));
    created.addEventListener("message", onMessage);
    created.addEventListener("error", onError);
    created.postMessage({ type: "prepare" });
  });
  return preparation;
}

// Ensure the shared worker exists and its session is ready. Safe to call
// repeatedly: concurrent callers share one preparation, and later callers
// reuse the ready session instead of creating a new one.
export function prepareLiveDetector(): Promise<Worker> {
  clearIdleTimer();
  if (worker && preparation) return preparation;
  return startWorker();
}

// Take the shared worker for a detection session. Resolves with the
// worker and the token identifying this hold; pass the token to
// releaseLiveDetector when the session ends. A release carrying an older
// token (a session that was replaced while its acquire was in flight) is
// ignored, so it cannot unload the worker under the current session.
export async function acquireLiveDetector(): Promise<{
  worker: Worker;
  token: number;
}> {
  const token = ++latestToken;
  activeToken = token;
  const acquired = await prepareLiveDetector();
  return { worker: acquired, token };
}

// End a detection session. The worker stays warm for IDLE_UNLOAD_MS so a
// quick return to the camera reuses the session; after that it is
// terminated to release its memory.
export function releaseLiveDetector(token: number) {
  if (token !== activeToken) return;
  activeToken = 0;
  scheduleIdleUnload();
}

// Drop a worker that errored or wedged so the next acquire starts from a
// clean worker instead of reusing a broken session.
export function discardLiveDetector(candidate: Worker) {
  if (worker !== candidate) return;
  clearIdleTimer();
  worker = undefined;
  preparation = undefined;
  activeToken = 0;
  candidate.terminate();
}

export function unloadLiveDetector() {
  clearIdleTimer();
  worker?.terminate();
  worker = undefined;
  preparation = undefined;
  activeToken = 0;
}

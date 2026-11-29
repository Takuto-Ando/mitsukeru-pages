import { env, InferenceSession, Tensor } from "onnxruntime-web/wasm";
import wasm from "../../node_modules/onnxruntime-web/dist/ort-wasm-simd-threaded.wasm?url";
import runtime from "../../node_modules/onnxruntime-web/dist/ort-wasm-simd-threaded.mjs?url";
import { decodeLiveBoxes, inputSize } from "./liveBoxes";
import { readLiveModel } from "./liveModel";

export type DetectionRequest =
  | { type: "prepare" }
  | { type: "frame"; pixels: ArrayBuffer; width: number; height: number };

env.wasm.numThreads = 1;
env.wasm.proxy = false;
env.wasm.wasmPaths = { wasm, mjs: runtime };
const planeSize = inputSize ** 2;
const channels = new Float32Array(planeSize * 3);
let session: InferenceSession;
let sessionPromise: Promise<InferenceSession> | undefined;

// B3: the WASM runtime binary (about 14 MiB before compression) is only
// fetched and compiled when the first InferenceSession is created, and
// the detector session cannot be created until the YOLOX model has been
// downloaded into Cache Storage. On a slow link those two waits used to
// run back to back: model download first, runtime transfer afterwards.
// Creating a session from this embedded 74-byte Identity model starts
// the runtime transfer and compilation immediately, in parallel with
// the model download; the real session is then created from the real
// model in the same worker, which B2 measured at about 20 ms once the
// backend is warm. The warm-up model never sees a camera frame.
const warmupModel = Uint8Array.from(
  atob(
    "CAdCAhANOkIKFgoBeBIBeRoEd2FybSIISWRlbnRpdHkSBndhcm11cFoPCgF4EgoKCAgBEgQKAggBYg8KAXkSCgoICAESBAoCCAE=",
  ),
  (character) => character.charCodeAt(0),
);
let backendWarmup: Promise<void> | undefined;
function warmBackend() {
  backendWarmup ??= InferenceSession.create(warmupModel, {
    executionProviders: ["wasm"],
  })
    .then(async (warm) => {
      await warm.release();
    })
    .catch(() => {
      // Warm-up is best effort: a failure here surfaces again, with its
      // real cause, when the detector session itself is created.
      backendWarmup = undefined;
    });
  return backendWarmup;
}
void warmBackend();

// The model download is owned by the page (preload / camera screen) and
// can still be in flight when this worker is created. Wait for it to
// land in Cache Storage instead of failing the preparation at once.
// The bound stays below the page-side model request budget so a truly
// failed download still ends in the existing error path.
const modelWaitMs = 180_000;
const modelPollMs = 250;
async function awaitLiveModel(): Promise<ArrayBuffer> {
  const deadline = Date.now() + modelWaitMs;
  for (;;) {
    const model = await readLiveModel().catch(() => undefined);
    if (model) return model;
    if (Date.now() >= deadline)
      throw new Error("Detection model has not been downloaded");
    await new Promise((resolve) => setTimeout(resolve, modelPollMs));
  }
}

self.onmessage = async ({ data }: MessageEvent<DetectionRequest>) => {
  try {
    if (data.type === "prepare") {
      // B2: a repeated prepare on the same worker reuses the session
      // instead of paying for a second InferenceSession.create and
      // dropping the first session unreleased.
      sessionPromise ??= (async () => {
        const [model] = await Promise.all([awaitLiveModel(), warmBackend()]);
        return InferenceSession.create(model, {
          executionProviders: ["wasm"],
        });
      })().catch((error) => {
        sessionPromise = undefined;
        throw error;
      });
      session = await sessionPromise;
      postMessage({ type: "ready" });
      return;
    }
    const pixels = new Uint8ClampedArray(data.pixels);
    for (let index = 0, source = 0; index < planeSize; index++, source += 4) {
      channels[index] = pixels[source + 2];
      channels[index + planeSize] = pixels[source + 1];
      channels[index + 2 * planeSize] = pixels[source];
    }
    const input = new Tensor("float32", channels, [1, 3, inputSize, inputSize]);
    try {
      const output = await session.run({ images: input });
      try {
        const boxes = decodeLiveBoxes(
          output.output.data as Float32Array,
          data.width,
          data.height,
        );
        postMessage({ type: "boxes", boxes });
      } finally {
        for (const tensor of Object.values(output)) tensor.dispose();
      }
    } finally {
      input.dispose();
    }
  } catch {
    postMessage({ type: "error" });
  }
};

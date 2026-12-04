import { env, InferenceSession, Tensor } from "onnxruntime-web/wasm";
import wasm from "../../node_modules/onnxruntime-web/dist/ort-wasm-simd-threaded.wasm?url";
import runtime from "../../node_modules/onnxruntime-web/dist/ort-wasm-simd-threaded.mjs?url";
import { adoptedAnimalById } from "../content/adoptedAnimals";
import type { SpeciesRecognition } from "./contracts";
import { readPhotoModel } from "./photoModel";
import { classifyRosterBioClip, nonAnimalRejections } from "./rosterClassifier";
import { groupPhotoReferences } from "./rosterPhotoReferences";
import { createPhotoReferenceMatcher } from "./photoReferenceMatcher";
import photoReferences from "./bioclip-photo-references-30.json";
import type { SpeciesImageFit, SpeciesPhoto } from "./species";
import { createRecentFrameResults } from "./recentFrameResults";
import { createLabelScorer } from "./labelScorer";
import promptBank from "./bioclip-labels-30.json";
import { savannaRecognitionGroupIds } from "./savannaScope";

env.wasm.numThreads = 1;
env.wasm.proxy = false;
env.wasm.wasmPaths = { wasm, mjs: runtime };

const size = 224;
const planeSize = size ** 2;
const mean = [0.48145466, 0.4578275, 0.40821073];
const std = [0.26862954, 0.26130258, 0.27577711];
const savannaLabels = new Set([
  ...savannaRecognitionGroupIds,
  ...nonAnimalRejections,
]);
let classifier: ReturnType<typeof createClassifier> | undefined;

async function createClassifier() {
  const canvas = new OffscreenCanvas(size, size);
  const context = canvas.getContext("2d", {
    alpha: false,
    willReadFrequently: true,
  });
  if (!context) throw new Error("Species image context unavailable");
  context.imageSmoothingQuality = "high";

  const channels = new Float32Array(planeSize * 3);
  const scoreLabels = createLabelScorer(promptBank);
  const matchPhoto = createPhotoReferenceMatcher(photoReferences);
  const groupIds = [...adoptedAnimalById.keys()];
  const session = await InferenceSession.create(await readPhotoModel(), {
    executionProviders: ["wasm"],
  });

  const recent =
    createRecentFrameResults<ReturnType<typeof classifyRosterBioClip>>();
  // Identical live pixels can have a different winner after the cutoff.
  const savannaRecent =
    createRecentFrameResults<ReturnType<typeof classifyRosterBioClip>>();
  const savannaGroupIds = [...savannaRecognitionGroupIds];
  // Photo review reads the same saved photo once per fit, and each read used
  // to repeat the data-URL fetch and image decode. Keep the latest decoded
  // bitmap and reuse it as the draw source while the photo is unchanged.
  // The rendered pixels are the same as a fresh decode, so recognition
  // results do not change. Captures made by the app are at most 1200x1500;
  // larger inputs keep the decode-and-close path so a big bitmap is never
  // retained.
  const decodedPhotoLimit = 4_194_304;
  let decodedPhoto: { source: string; image: ImageBitmap } | undefined;
  const decodePhoto = async (photo: SpeciesPhoto) => {
    if (typeof photo !== "string")
      return { image: await createImageBitmap(photo), pooled: false };
    if (decodedPhoto?.source === photo)
      return { image: decodedPhoto.image, pooled: true };
    const blob = await (await fetch(photo)).blob();
    const image = await createImageBitmap(blob);
    if (image.width * image.height > decodedPhotoLimit)
      return { image, pooled: false };
    decodedPhoto?.image.close();
    decodedPhoto = { source: photo, image };
    return { image, pooled: true };
  };
  const recognize = async (
    photo: SpeciesPhoto,
    fit: SpeciesImageFit = "crop",
    savannaOnly = false,
  ) => {
    if (typeof photo === "string" && !photo.startsWith("data:image/"))
      throw new Error("No local photo");
    const { image, pooled } = await decodePhoto(photo);
    try {
      if (fit === "contain") {
        const scale = size / Math.max(image.width, image.height);
        const width = image.width * scale;
        const height = image.height * scale;
        context.fillStyle = "#7b7568";
        context.fillRect(0, 0, size, size);
        context.drawImage(
          image,
          (size - width) / 2,
          (size - height) / 2,
          width,
          height,
        );
      } else {
        const side = Math.min(image.width, image.height);
        context.drawImage(
          image,
          (image.width - side) / 2,
          (image.height - side) / 2,
          side,
          side,
          0,
          0,
          size,
          size,
        );
      }
    } finally {
      if (!pooled) image.close();
    }
    const { data } = context.getImageData(0, 0, size, size);
    const pixels =
      typeof photo === "string"
        ? undefined
        : new Uint32Array(data.buffer, data.byteOffset, data.byteLength / 4);
    const cache = savannaOnly ? savannaRecent : recent;
    const previous = pixels && cache.read(pixels);
    if (previous) return previous;
    for (let channel = 0; channel < mean.length; channel++) {
      const offset = channel * planeSize;
      for (let index = 0; index < planeSize; index++) {
        channels[offset + index] =
          (data[index * 4 + channel] / 255 - mean[channel]) / std[channel];
      }
    }

    const input = new Tensor("float32", channels, [1, 3, size, size]);
    try {
      const { embedding } = await session.run({ pixels: input });
      try {
        const features = embedding.data as Float32Array;
        const output = scoreLabels(
          features,
          savannaOnly ? savannaLabels : undefined,
        );
        const result = classifyRosterBioClip(
          output,
          matchPhoto
            ? (groupIds) => groupPhotoReferences(matchPhoto, features, groupIds)
            : undefined,
          // Live video and tiles use blobs. Only saved photos need the manual
          // suggestion, and only when standard recognition has no candidates.
          {
            allowReferenceSuggestion: typeof photo === "string",
            ...(savannaOnly && { groupIds: savannaRecognitionGroupIds }),
          },
        );
        const recognition: SpeciesRecognition = result.recognition;
        if (pixels) {
          const [top, second] = output.sort((a, b) => b.cosine - a.cosine);
          if (top && adoptedAnimalById.has(top.label) && top.cosine >= 0.26) {
            const lead = top.cosine - (second?.cosine ?? 0);
            const [match, runner] =
              matchPhoto && top.cosine >= 0.28 && lead >= 0.02
                ? [
                    ...groupPhotoReferences(
                      matchPhoto,
                      features,
                      savannaOnly ? savannaGroupIds : groupIds,
                    ),
                  ].sort((a, b) => b[1] - a[1])
                : [];
            recognition.cameraEvidence = {
              groupId: top.label,
              similarity: top.cosine,
              lead,
              referenceAgrees:
                top.cosine >= 0.28 &&
                lead >= 0.02 &&
                match?.[0] === top.label &&
                match[1] >= 0.6 &&
                match[1] - (runner?.[1] ?? 1) >= 0.035,
            };
          }
          cache.write(pixels, result);
        }
        return result;
      } finally {
        embedding.dispose();
      }
    } finally {
      input.dispose();
    }
  };
  return {
    recognize,
    dispose: () => {
      decodedPhoto?.image.close();
      decodedPhoto = undefined;
      return session.release();
    },
  };
}

self.onmessage = async (
  event: MessageEvent<{
    photo?: SpeciesPhoto;
    fit?: SpeciesImageFit;
    savannaOnly?: boolean;
  }>,
) => {
  try {
    const { recognize } = await (classifier ??= createClassifier());
    if (!event.data.photo) {
      postMessage({ type: "result", result: { status: "ready" } });
      return;
    }
    postMessage({ type: "progress", text: "写真から候補を探しています…" });
    const { candidates, recognition, referenceSuggestion } = await recognize(
      event.data.photo,
      event.data.fit,
      event.data.savannaOnly,
    );
    postMessage({
      type: "result",
      result: candidates.length
        ? { status: "candidates", candidates, recognition }
        : {
            status: "unknown",
            recognition,
            referenceSuggestion,
            reason:
              "はっきり識別できませんでした。下から動物を選んでください。",
          },
    });
  } catch (error) {
    console.warn(
      "Species model could not run:",
      error instanceof Error
        ? error.message.replace(/data:[^\s"]+/g, "[local-image]").slice(0, 240)
        : "runtime-error",
    );
    const failed = classifier;
    classifier = undefined;
    void failed?.then(({ dispose }) => dispose()).catch(() => {});
    postMessage({
      type: "result",
      result: {
        status: "unavailable",
        reason: navigator.onLine
          ? "モデルを利用できませんでした。通信・メモリ状況を確認するか、下から動物を選んでください。"
          : "オフラインAIの準備がありません。下から動物を選んでください。",
      },
    });
  }
};

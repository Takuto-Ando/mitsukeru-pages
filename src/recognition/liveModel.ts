import { trackDownloadedBytes, withDownloadDeadline } from "./download";

const version = "yolox-nano-coco-0.1.1rc0";
const cacheName = "zooketch-detection-" + version;
export const liveModelEvent = "zooketch:live-model-cached";
export const liveModelProgressEvent = "zooketch:live-model-progress";
export const liveModelBytes = 3_659_407;

function modelUrl() {
  return new URL(
    import.meta.env.BASE_URL + "models/" + version + ".onnx",
    self.location.origin,
  ).href;
}

// An entry only counts as cached when its body reads back at exactly
// the expected size. A truncated or unreadable entry is dropped, so the
// readiness checks, the camera's download gate and the worker all treat
// it as missing and the next download repairs it.
async function usableEntry(cache: Cache, url: string) {
  const response = await cache.match(url);
  if (!response) return undefined;
  try {
    const bytes = await response.arrayBuffer();
    if (bytes.byteLength === liveModelBytes) return bytes;
  } catch {
    // An unreadable entry is dropped like a truncated one.
  }
  await cache.delete(url).catch(() => undefined);
  return undefined;
}

export async function liveModelCached() {
  try {
    return Boolean(await usableEntry(await caches.open(cacheName), modelUrl()));
  } catch {
    return false;
  }
}

let downloading: Promise<void> | undefined;
let downloadedBytes = 0;

function updateProgress(bytes: number) {
  const previous = Math.floor((100 * downloadedBytes) / liveModelBytes);
  downloadedBytes = bytes;
  const current = Math.floor((100 * bytes) / liveModelBytes);
  if (current !== previous)
    window.dispatchEvent(new Event(liveModelProgressEvent));
}

export function liveModelDownloadedBytes() {
  return downloadedBytes;
}

export function downloadLiveModel() {
  // B3: the deadline is a stall watchdog, not a budget. It used to be
  // 60 s, calibrated when the detector model was the only large
  // transfer in flight. With the detector runtime transferring in
  // parallel (B3) a legitimate 1.6 Mbps download of the model alone
  // can pass 60 s; hitting the cap aborts the fetch and restarts it
  // from byte zero, which is strictly worse. 180 s matches the
  // species recognizer model request budget.
  return (downloading ??= withDownloadDeadline(180_000, async (signal) => {
    const cache = await caches.open(cacheName);
    const url = modelUrl();
    if (!(await usableEntry(cache, url))) {
      signal.throwIfAborted();
      updateProgress(0);
      const response = await fetch(url, { signal, priority: "high" });
      if (!response.ok) throw new Error("Detection model download failed");
      const bytes = await trackDownloadedBytes(response, (loaded) => {
        if (!signal.aborted) updateProgress(loaded);
      }).arrayBuffer();
      if (bytes.byteLength !== liveModelBytes)
        throw new Error("Unexpected detection model size");
      signal.throwIfAborted();
      await cache.put(
        url,
        new Response(bytes, {
          headers: { "Content-Type": "application/octet-stream" },
        }),
      );
      signal.throwIfAborted();
      if (!(await cache.match(url)))
        throw new Error("Detection model was not saved");
    }
    signal.throwIfAborted();
    updateProgress(liveModelBytes);
    window.dispatchEvent(new Event(liveModelEvent));
  }).finally(() => {
    downloading = undefined;
  }));
}

export async function readLiveModel() {
  const cache = await caches.open(cacheName);
  const bytes = await usableEntry(cache, modelUrl());
  if (!bytes) throw new Error("Detection model has not been downloaded");
  return bytes;
}

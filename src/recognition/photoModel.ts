import { withDownloadDeadline } from "./download";

import photoModel from "./bioclip-model.json";

export { photoModel };

export const photoModelEvent = "zooketch:photo-model-cached";
export const photoModelDownloadEvent = "zooketch:photo-model-download";
export const photoModelProgressEvent = "zooketch:photo-model-progress";

function cacheKey() {
  return new URL(photoModel.cachePath, location.origin).href;
}

async function modelIntegrityError(bytes: ArrayBuffer) {
  if (bytes.byteLength !== photoModel.bytes)
    return new Error("Unexpected species model size");
  const hash = await crypto.subtle.digest("SHA-256", bytes);
  const hex = Array.from(new Uint8Array(hash), (byte) =>
    byte.toString(16).padStart(2, "0"),
  ).join("");
  if (hex !== photoModel.sha256)
    return new Error("Unexpected species model SHA-256");
}

export function canAutoDownloadPhotoModel() {
  const { onLine, connection } = navigator as Navigator & {
    connection?: {
      saveData?: boolean;
      type?: string;
      effectiveType?: string;
    };
  };
  return (
    onLine &&
    !connection?.saveData &&
    connection?.type !== "cellular" &&
    !/2g|3g/.test(connection?.effectiveType ?? "")
  );
}

export async function photoModelCached() {
  try {
    const cache = await caches.open(photoModel.cache);
    return Boolean(await cache.match(cacheKey()));
  } catch {
    return false;
  }
}

async function fetchPhotoModel(
  signal: AbortSignal,
  onBytes?: (downloaded: number) => void,
) {
  // Fetch supplies decoded bytes. Stream each part into the same model buffer.
  const bytes = new Uint8Array(photoModel.bytes);
  let downloaded = 0;
  for (const chunk of photoModel.chunks) {
    const url = new URL(import.meta.env.BASE_URL + chunk, location.origin);
    const response = await fetch(url.href, {
      mode: "same-origin",
      priority: "low",
      signal,
    });
    if (
      !response.ok ||
      !response.body ||
      response.headers.get("Content-Type")?.includes("text/html")
    )
      throw new Error("Species model download failed");
    const reader = response.body.getReader();
    try {
      for (;;) {
        const { done, value } = await reader.read();
        signal.throwIfAborted();
        if (done) break;
        if (downloaded + value.byteLength > bytes.byteLength)
          throw new Error("Unexpected species model size");
        bytes.set(value, downloaded);
        downloaded += value.byteLength;
        onBytes?.(downloaded);
      }
    } catch (error) {
      void reader.cancel().catch(() => undefined);
      throw error;
    } finally {
      reader.releaseLock();
    }
  }
  if (downloaded !== bytes.byteLength)
    throw new Error("Unexpected species model size");
  const error = await modelIntegrityError(bytes.buffer);
  if (error) throw error;
  return bytes;
}

async function storePhotoModel({
  onDownload,
  onBytes,
}: {
  onDownload?: () => void;
  onBytes?: (downloaded: number) => void;
} = {}) {
  // Bound both the cross-tab lock and cache I/O. A stuck browser operation
  // must release the UI's in-flight download so another attempt is possible.
  // At 200 KB/s the model takes about 437 s before cache overhead.
  return withDownloadDeadline(600_000, (signal) => {
    const download = async () => {
      const cache = await caches.open(photoModel.cache);
      const key = cacheKey();
      if (await cache.match(key)) return;
      signal.throwIfAborted();
      if (!navigator.onLine) throw new Error("No offline species model");
      onDownload?.();
      const bytes = await fetchPhotoModel(signal, onBytes);
      signal.throwIfAborted();
      await cache.put(
        key,
        new Response(bytes, {
          headers: { "Content-Type": "application/octet-stream" },
        }),
      );
      signal.throwIfAborted();
      if (!(await cache.match(key)))
        throw new Error("Species model was not saved");
    };
    return navigator.locks
      ? navigator.locks.request(
          "zooketch-photo-model-download",
          { signal },
          download,
        )
      : download();
  });
}

let pending: Promise<void> | undefined;
let fetching = false;
let downloadedBytes = 0;

function updateProgress(bytes: number) {
  const previous = Math.floor((100 * downloadedBytes) / photoModel.bytes);
  downloadedBytes = bytes;
  const current = Math.floor((100 * bytes) / photoModel.bytes);
  if (current !== previous)
    window.dispatchEvent(new Event(photoModelProgressEvent));
}

export function photoModelDownloadedBytes() {
  return downloadedBytes;
}

export function photoModelDownloading() {
  return fetching;
}

export function photoDownloadInProgress() {
  return pending;
}

export function downloadPhotoModel() {
  return (pending ??= storePhotoModel({
    onDownload: () => {
      fetching = true;
      updateProgress(0);
      window.dispatchEvent(new Event(photoModelDownloadEvent));
    },
    onBytes: updateProgress,
  })
    .then(() => {
      updateProgress(photoModel.bytes);
      window.dispatchEvent(new Event(photoModelEvent));
    })
    .finally(() => {
      pending = undefined;
      if (fetching) {
        fetching = false;
        window.dispatchEvent(new Event(photoModelDownloadEvent));
      }
    }));
}

export async function readPhotoModel() {
  const cache = await caches.open(photoModel.cache);
  const key = cacheKey();
  type CacheRead = {
    bytes?: ArrayBuffer;
    failure?: unknown;
  };
  async function readCache(): Promise<CacheRead> {
    const response = await cache.match(key);
    if (!response) return {};
    let bytes: ArrayBuffer;
    try {
      bytes = await response.arrayBuffer();
    } catch (failure) {
      // An unreadable cache body may recover on a later offline launch.
      if (navigator.onLine) await cache.delete(key).catch(() => undefined);
      return { failure };
    }
    const failure = await modelIntegrityError(bytes);
    if (!failure) return { bytes };
    await cache.delete(key).catch(() => undefined);
    return { failure };
  }

  const cached = await readCache();
  if (cached.bytes) return cached.bytes;
  if (cached.failure && !navigator.onLine) throw cached.failure;
  await storePhotoModel();
  const downloaded = await readCache();
  if (downloaded.bytes) return downloaded.bytes;
  if (downloaded.failure) throw downloaded.failure;
  throw new Error("Species model cache miss");
}

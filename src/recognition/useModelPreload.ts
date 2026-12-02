import { useEffect } from "react";
import { prepareLiveDetector } from "./liveDetector";
import { downloadLiveModel } from "./liveModel";
import {
  canAutoDownloadPhotoModel,
  downloadPhotoModel,
  photoModelCached,
} from "./photoModel";
import { speciesRecognizer } from "./species";

export function useModelPreload({
  photo = true,
  enabled = true,
  warmPhoto = false,
  warmLive = false,
} = {}) {
  useEffect(() => {
    if (!enabled) return;
    let disposed = false;
    let live: Promise<void> | undefined;
    let startedPhoto = false;

    function prepare() {
      if (document.hidden) return;
      if (navigator.onLine) {
        // B3: start the detector warm-up together with the model
        // download, not after it. The live worker now waits for the
        // model to land in Cache Storage while its WASM runtime is
        // already transferring and compiling, so on a slow link the
        // two waits overlap instead of running back to back.
        if (warmLive && !disposed) void prepareLiveDetector().catch(() => {});
        live ??= downloadLiveModel()
          .then(() => undefined)
          .catch(() => {
            live = undefined;
          });
      }
      if (!photo || startedPhoto) return;
      startedPhoto = true;
      void (async () => {
        try {
          const cached = await photoModelCached();
          if (disposed || document.hidden) {
            startedPhoto = false;
            return;
          }
          if (!cached) {
            // Prioritize the white frame on slow links when the species
            // model needs a transfer. Cached models can be opened at once.
            if (live) await live;
            if (warmLive && navigator.onLine && !disposed && !document.hidden)
              await Promise.race([
                prepareLiveDetector().catch(() => {}),
                new Promise((resolve) => setTimeout(resolve, 150_000)),
              ]);
            if (disposed || document.hidden || !canAutoDownloadPhotoModel()) {
              startedPhoto = false;
              return;
            }
            await downloadPhotoModel();
          }
          if (warmPhoto && !disposed && !document.hidden)
            startedPhoto =
              (await speciesRecognizer.prepare()).status === "ready";
        } catch {
          startedPhoto = false;
        }
      })();
    }
    const initial = window.setTimeout(prepare, 350);
    window.addEventListener("online", prepare);
    document.addEventListener("visibilitychange", prepare);
    return () => {
      disposed = true;
      window.clearTimeout(initial);
      window.removeEventListener("online", prepare);
      document.removeEventListener("visibilitychange", prepare);
    };
  }, [enabled, photo, warmPhoto, warmLive]);
}

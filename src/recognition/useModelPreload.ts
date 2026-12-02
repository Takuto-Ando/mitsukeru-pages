import { useEffect } from "react";
import { afterUiFontReady } from "../typography";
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
      if (document.hidden || document.documentElement.dataset.uiFont === "loading") return;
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
      // Preparing the name model does not depend on the detector's
      // session, but its download is by far the largest transfer
      // (about 87 MB against the detector's 3.7 MB) and the white
      // frame does not need it. B3: on a slow link it used to start at
      // the same moment as the detector download and take bandwidth
      // away from both the detector model and the detector runtime.
      // Let the detector download settle first; the species download
      // still runs during preload, and every consumer can start it on
      // demand if it is not cached yet.
      if (!photo || startedPhoto) return;
      startedPhoto = true;
      void (async () => {
        try {
          if (live) await live;
          // With warmLive the detector session is prepared during
          // preload as well; wait for it (bounded, best effort) so the
          // species transfer cannot take bandwidth from the runtime
          // transfer that the white frame still needs. The bound has
          // to cover a slow-link runtime transfer (the WASM binary
          // alone needs about 70 s at 1.6 Mbps), so it matches the
          // camera screen species gate instead of a short guess.
          if (warmLive)
            await Promise.race([
              prepareLiveDetector().catch(() => {}),
              new Promise((resolve) => setTimeout(resolve, 150_000)),
            ]);
          const cached = await photoModelCached();
          if (disposed || document.hidden) {
            startedPhoto = false;
            return;
          }
          if (!cached) {
            if (!canAutoDownloadPhotoModel()) {
              startedPhoto = false;
              return;
            }
            await downloadPhotoModel();
          }
          if (warmPhoto && !disposed && !document.hidden)
            await speciesRecognizer.prepare();
        } catch {
          startedPhoto = false;
        }
      })();
    }
    const cancelInitial = afterUiFontReady(prepare, 350);
    window.addEventListener("online", prepare);
    document.addEventListener("visibilitychange", prepare);
    return () => {
      disposed = true;
      cancelInitial();
      window.removeEventListener("online", prepare);
      document.removeEventListener("visibilitychange", prepare);
    };
  }, [enabled, photo, warmPhoto, warmLive]);
}

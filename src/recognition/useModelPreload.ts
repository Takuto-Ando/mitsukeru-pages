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
    let live: Promise<void | undefined> | undefined;
    let startedPhoto = false;

    function prepare() {
      if (document.hidden) return;
      if (navigator.onLine)
        live ??= downloadLiveModel()
          .then(() => {
            // B2: pay the detector's one-time WASM start-up during
            // preload, while the user is still on the title/home screen,
            // so opening the camera does not wait ~200 ms or more for
            // InferenceSession.create. The warmed worker unloads itself
            // after an idle window if the camera is never opened.
            if (warmLive && !disposed && !document.hidden)
              void prepareLiveDetector().catch(() => {});
            return undefined;
          })
          .catch(() => {
            live = undefined;
          });
      // Preparing the name model does not depend on the detector's download.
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

import { useEffect, useState } from "react";
import { useI18n } from "../i18n/I18n";
import type { MessageKey } from "../i18n/messages";
import { downloadLiveModel } from "../recognition/liveModel";
import { useLiveModelCached } from "../recognition/useLiveDetection";
import {
  downloadPhotoModel,
  photoModelCached,
  photoModelEvent,
} from "../recognition/photoModel";

export function RecognitionPreparation() {
  const { t } = useI18n();
  const liveReady = useLiveModelCached();
  const [photoReady, setPhotoReady] = useState(false);
  const [preparing, setPreparing] = useState<"live" | "photo">();
  const [message, setMessage] = useState<MessageKey>();
  useEffect(() => {
    let mounted = true;
    let latestCheck = 0;
    const refresh = () => {
      const request = ++latestCheck;
      void photoModelCached().then((cached) => {
        if (mounted && request === latestCheck) setPhotoReady(cached);
      });
    };
    refresh();
    window.addEventListener(photoModelEvent, refresh);
    window.addEventListener("pageshow", refresh);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      mounted = false;
      window.removeEventListener(photoModelEvent, refresh);
      window.removeEventListener("pageshow", refresh);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, []);

  async function prepareLive() {
    setPreparing("live");
    setMessage("settings.recognition.liveDownloading");
    try {
      await downloadLiveModel();
      setMessage("settings.recognition.liveSaved");
    } catch {
      setMessage("settings.recognition.saveFailed");
    } finally {
      setPreparing(undefined);
    }
  }

  async function preparePhoto() {
    setPreparing("photo");
    setMessage("settings.recognition.photoDownloading");
    try {
      await downloadPhotoModel();
      setPhotoReady(true);
      setMessage("settings.recognition.photoSaved");
    } catch {
      setMessage("settings.recognition.saveFailed");
    } finally {
      setPreparing(undefined);
    }
  }

  return (
    <details className="recognition-settings">
      <summary>{t("settings.recognition.title")}</summary>
      <div className="recognition-downloads">
        <button
          type="button"
          disabled={!!preparing || liveReady}
          onClick={() => void prepareLive()}
        >
          {t(
            liveReady
              ? "settings.recognition.liveReady"
              : "settings.recognition.downloadLive",
          )}
        </button>
        <button
          type="button"
          disabled={!!preparing || photoReady}
          onClick={() => void preparePhoto()}
        >
          {t(
            photoReady
              ? "settings.recognition.photoReady"
              : "settings.recognition.downloadPhoto",
          )}
        </button>
      </div>
      <p role="status">{message && t(message)}</p>
      <p className="quiet-note">{t("settings.recognition.note")}</p>
    </details>
  );
}

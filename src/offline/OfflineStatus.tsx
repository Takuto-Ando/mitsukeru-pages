import { useEffect, useState } from "react";
import { useI18n } from "../i18n/I18n";
import type { MessageKey } from "../i18n/messages";
export function OfflineStatus() {
  const { t } = useI18n();
  const [message, setMessage] = useState<MessageKey>(
    "settings.offline.checking",
  );
  useEffect(() => {
    if (!import.meta.env.PROD) {
      setMessage("settings.offline.dev");
      return;
    }
    if (!/^https?:$/.test(location.protocol)) {
      setMessage("settings.offline.bundled");
      return;
    }
    if (!("serviceWorker" in navigator)) {
      setMessage("settings.offline.unavailable");
      return;
    }
    let alive = true;
    let registration: ServiceWorkerRegistration | undefined;
    let closeStatus: (() => void) | undefined;
    const check = () => {
      if (!alive) return;
      closeStatus?.();
      const worker = navigator.serviceWorker.controller ?? registration?.active;
      if (!worker) return;
      const channel = new MessageChannel();
      const close = () => {
        clearTimeout(timeout);
        channel.port1.onmessage = null;
        channel.port1.close();
        channel.port2.close();
      };
      const timeout = window.setTimeout(() => {
        close();
        if (alive) setMessage("settings.offline.timeout");
      }, 10000);
      closeStatus = close;
      channel.port1.onmessage = (e) => {
        close();
        if (alive)
          setMessage(
            e.data?.ready
              ? "settings.offline.ready"
              : "settings.offline.incomplete",
          );
      };
      try {
        worker.postMessage("offline-status", [channel.port2]);
      } catch {
        close();
        if (alive) setMessage("settings.offline.checkFailed");
      }
    };
    void navigator.serviceWorker
      .register(import.meta.env.BASE_URL + "sw.js", {
        scope: import.meta.env.BASE_URL,
        updateViaCache: "none",
      })
      .then((reg) => {
        if (!alive) return;
        registration = reg;
        check();
        void navigator.serviceWorker.ready.then(check);
      })
      .catch(() => {
        if (alive) setMessage("settings.offline.prepareFailed");
      });
    navigator.serviceWorker.addEventListener("controllerchange", check);
    return () => {
      alive = false;
      closeStatus?.();
      navigator.serviceWorker.removeEventListener("controllerchange", check);
    };
  }, []);
  return (
    <details className="offline-status">
      <summary>{t("settings.offline.title")}</summary>
      <p role="status">{t(message)}</p>
      <p className="quiet-note">{t("settings.offline.note")}</p>
    </details>
  );
}

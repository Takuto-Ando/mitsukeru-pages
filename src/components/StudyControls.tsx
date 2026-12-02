import { useEffect, useState, useSyncExternalStore } from "react";
import { useI18n } from "../i18n/I18n";
import type { MessageKey } from "../i18n/messages";
import {
  initializeStudy,
  studyStatus,
  subscribeStudy,
  startStudy,
  stopStudy,
  withdrawStudy,
  exportStudy,
} from "../research/study";

export function StudyControls() {
  const { t } = useI18n();
  const status = useSyncExternalStore(subscribeStudy, studyStatus),
    [consent, setConsent] = useState(false),
    [comparisonStudy, setComparisonStudy] = useState(false),
    [code, setCode] = useState(""),
    [busy, setBusy] = useState(false),
    [message, setMessage] = useState<MessageKey>();
  useEffect(() => {
    void initializeStudy();
  }, []);
  const run = async (action: () => Promise<unknown>, success: MessageKey) => {
    setBusy(true);
    setMessage(undefined);
    try {
      await action();
      setMessage(success);
    } catch {
      setMessage("settings.study.operationFailed");
    } finally {
      setBusy(false);
    }
  };
  return (
    <details className="study-controls">
      <summary>
        {t(
          status.collecting ? "settings.study.active" : "settings.study.title",
        )}
      </summary>
      <p>{t("settings.study.optional")}</p>
      <p>{t("settings.study.scope")}</p>
      <p>{t("settings.study.withdrawal")}</p>
      {!status.collecting && (
        <>
          <label className="participant-field">
            {t("settings.study.codeField")}
            <input
              type="text"
              inputMode="text"
              autoCapitalize="off"
              autoCorrect="off"
              maxLength={24}
              placeholder={t("settings.study.codePlaceholder")}
              value={code}
              onChange={(e) =>
                setCode(e.target.value.replace(/[^A-Za-z0-9_-]/g, ""))
              }
            />
          </label>
          <label className="consent-check">
            <input
              type="checkbox"
              checked={comparisonStudy}
              onChange={(e) => setComparisonStudy(e.target.checked)}
            />
            {t("settings.study.comparison")}
          </label>
          <p className="quiet-note">{t("settings.study.comparisonNote")}</p>
          <label className="consent-check">
            <input
              type="checkbox"
              checked={consent}
              onChange={(e) => setConsent(e.target.checked)}
            />
            {t("settings.study.consent")}
          </label>
          <button
            className="primary"
            disabled={!consent || !status.ready || busy}
            onClick={() =>
              void run(
                () => startStudy(consent, code, comparisonStudy),
                "settings.study.started",
              )
            }
          >
            {t("settings.study.start")}
          </button>
        </>
      )}
      {status.collecting && (
        <>
          {status.participantCode && (
            <p className="quiet-note">
              {t("settings.study.codeLabel")}
              <strong>{status.participantCode}</strong>
            </p>
          )}
          <button
            className="text-button"
            disabled={busy}
            onClick={() => void run(stopStudy, "settings.study.stopped")}
          >
            {t("settings.study.stop")}
          </button>
        </>
      )}
      {status.consented && (
        <>
          <div className="study-export">
            <button
              disabled={busy}
              onClick={() =>
                void run(
                  () => exportStudy("json"),
                  "settings.study.exportedJson",
                )
              }
            >
              {t("settings.study.exportJson")}
            </button>
            <button
              disabled={busy}
              onClick={() =>
                void run(() => exportStudy("csv"), "settings.study.exportedCsv")
              }
            >
              {t("settings.study.exportCsv")}
            </button>
          </div>
          <button
            className="text-button"
            disabled={busy}
            onClick={() =>
              void run(async () => {
                await withdrawStudy();
                setConsent(false);
                setComparisonStudy(false);
                setCode("");
              }, "settings.study.withdrawn")
            }
          >
            {t("settings.study.withdraw")}
          </button>
        </>
      )}
      {(message || status.error) && (
        <p role="status">
          {status.error
            ? t(`settings.study.${status.error}`)
            : message && t(message)}
        </p>
      )}
    </details>
  );
}

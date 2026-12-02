import { useEffect, useRef, useState } from "react";
import { X, BookOpenText } from "lucide-react";
import { RecognitionPreparation } from "./RecognitionPreparation";
import { OfflineStatus } from "../offline/OfflineStatus";
import { SpeechSettings, stopSpeech } from "../speech/Speech";
import { StudyControls } from "./StudyControls";
import { useI18n } from "../i18n/I18n";
import { ObservationPreferenceControls } from "./ObservationPreferences";
import type { ObservationPreferences } from "../replica/preferences";
import {
  automaticStudyShare,
  flushShareQueue,
  loadShareConfig,
  managedProductionShare,
  countPendingShares,
  pendingShareCount,
  saveShareConfig,
} from "../future/share";
export function SettingsDialog({
  open,
  onClose,
  furigana,
  onFuriganaChange,
  returnFocus,
  product = false,
  preferences,
  onPreferencesChange,
  onTutorial,
}: {
  returnFocus?: React.RefObject<HTMLElement | null>;
  open: boolean;
  onClose: () => void;
  product?: boolean;
  furigana?: boolean;
  onFuriganaChange?: () => void;
  preferences?: ObservationPreferences;
  onPreferencesChange?: (next: ObservationPreferences) => void;
  onTutorial?: () => void;
}) {
  const { t } = useI18n();
  const dialog = useRef<HTMLDialogElement>(null);
  const wasOpen = useRef(false);
  const [share, setShare] = useState(loadShareConfig);
  const [pending, setPending] = useState(pendingShareCount);
  const [sentCount, setSentCount] = useState<number>();
  const refreshPending = () => void countPendingShares().then(setPending);
  useEffect(() => {
    const element = dialog.current;
    if (open && !element?.open) {
      wasOpen.current = true;
      stopSpeech();
      element?.showModal();
      refreshPending();
    } else if (!open && wasOpen.current) {
      wasOpen.current = false;
      if (element?.open) element.close();
      // Safari does not focus a button on pointer activation, so the native
      // dialog alone cannot always restore the originating control.
      if (returnFocus?.current?.isConnected)
        returnFocus.current.focus({ preventScroll: true });
    }
  }, [open, returnFocus]);
  return (
    <dialog
      ref={dialog}
      className="settings-dialog"
      aria-labelledby="settings-title"
      onCancel={onClose}
      onClose={onClose}
    >
      <div className="settings-heading">
        <h2 id="settings-title">
          {t(product ? "settings.myPage" : "settings.title")}
        </h2>
        <button
          type="button"
          onClick={onClose}
          aria-label={t("settings.close")}
        >
          <X aria-hidden="true" size={22} />
        </button>
      </div>
      <div className="settings-content">
        {open && preferences && onPreferencesChange && (
          <>
            <ObservationPreferenceControls
              preferences={preferences}
              onChange={onPreferencesChange}
            />
            <div className="observation-my-page-actions">
              <button
                type="button"
                className="observation-setting-button"
                aria-pressed={preferences.deviceSaveEnabled}
                onClick={() =>
                  onPreferencesChange({
                    ...preferences,
                    deviceSaveEnabled: !preferences.deviceSaveEnabled,
                  })
                }
              >
                {`${t("settings.deviceSave")} `}
                {t(
                  preferences.deviceSaveEnabled
                    ? "settings.on"
                    : "settings.off",
                )}
              </button>
              {onTutorial && (
                <button
                  type="button"
                  className="observation-setting-button"
                  onClick={onTutorial}
                >
                  {t("settings.tutorial")}
                </button>
              )}
            </div>
          </>
        )}
        {!preferences && onFuriganaChange && (
          <div className="sound-setting">
            <span>
              <BookOpenText aria-hidden="true" size={19} />
              {t("settings.furigana")}
            </span>
            <button aria-pressed={!!furigana} onClick={onFuriganaChange}>
              {`${t("settings.furigana")} `}
              {t(furigana ? "settings.on" : "settings.off")}
            </button>
          </div>
        )}
        {!product && <SpeechSettings />}
        {!automaticStudyShare && (
          <details className="dictionary-check">
            <summary>{t("settings.share.title")}</summary>
            <div className="share-setting">
              <label className="share-consent">
                <input
                  type="checkbox"
                  checked={share.consent}
                  onChange={(event) => {
                    const next = { ...share, consent: event.target.checked };
                    setShare(next);
                    saveShareConfig(next);
                    if (next.consent)
                      void flushShareQueue().then(refreshPending);
                  }}
                />
                {t(
                  managedProductionShare
                    ? "settings.share.managedConsent"
                    : "settings.share.consent",
                )}
              </label>
              {!product && !managedProductionShare && (
                <>
                  <label>
                    {t("settings.share.endpoint")}
                    <input
                      type="url"
                      value={share.endpoint}
                      placeholder="https://script.google.com/macros/s/…/exec"
                      onChange={(event) => {
                        const next = {
                          ...share,
                          endpoint: event.target.value.trim(),
                        };
                        setShare(next);
                        saveShareConfig(next);
                      }}
                    />
                  </label>
                  <label>
                    {t("settings.share.token")}
                    <input
                      type="password"
                      autoComplete="off"
                      value={share.token}
                      onChange={(event) => {
                        const next = {
                          ...share,
                          token: event.target.value.trim(),
                        };
                        setShare(next);
                        saveShareConfig(next);
                      }}
                    />
                  </label>
                </>
              )}
              <p className="profile-setting-note">
                {t("settings.share.pendingPrefix")}
                {pending}
                {t("settings.share.pendingSuffix")}
                {t(
                  managedProductionShare
                    ? "settings.share.managedDetail"
                    : "settings.share.detail",
                )}
                {t("settings.share.exclusions")}
              </p>
              {!product && (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      void flushShareQueue().then((sent) => {
                        refreshPending();
                        setSentCount(sent);
                      });
                    }}
                  >
                    {t("settings.share.tryNow")}
                  </button>
                  {sentCount !== undefined && (
                    <p role="status">
                      {sentCount > 0
                        ? t("settings.share.sent", { count: sentCount })
                        : t("settings.share.noSend")}
                    </p>
                  )}
                </>
              )}
            </div>
          </details>
        )}
        {!product && (
          <>
            <OfflineStatus />
            {open && <RecognitionPreparation />}
            <StudyControls />
          </>
        )}
      </div>
      <button className="settings-done" type="button" onClick={onClose}>
        {t("settings.done")}
      </button>
    </dialog>
  );
}

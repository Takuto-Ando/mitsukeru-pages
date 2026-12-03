import { useEffect, useRef, useState } from "react";
import { X, BookOpenText } from "lucide-react";
import { RecognitionPreparation } from "./RecognitionPreparation";
import { OfflineStatus } from "../offline/OfflineStatus";
import { SpeechSettings, stopSpeech } from "../speech/Speech";
import { StudyControls } from "./StudyControls";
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

const photoConsentLabel = "撮影した写真を研究用に自動で送る";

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
  const dialog = useRef<HTMLDialogElement>(null);
  const pressedBackdrop = useRef(false);
  const wasOpen = useRef(false);
  const [share, setShare] = useState(loadShareConfig);
  const [pending, setPending] = useState(pendingShareCount);
  const [shareNote, setShareNote] = useState("");
  const refreshPending = () => void countPendingShares().then(setPending);
  const ShareSection = product ? "div" : "details";
  const photoSharing = product && managedProductionShare;
  useEffect(() => {
    const element = dialog.current;
    if (open && !element?.open) {
      wasOpen.current = true;
      stopSpeech();
      setShare(loadShareConfig());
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
      data-product={product || undefined}
      aria-label={product ? "せってい" : undefined}
      aria-labelledby={product ? undefined : "settings-title"}
      onCancel={onClose}
      onClose={onClose}
      onPointerDown={(event) => {
        pressedBackdrop.current =
          product && event.button === 0 && event.target === event.currentTarget;
      }}
      onClick={(event) => {
        const dismiss =
          pressedBackdrop.current && event.target === event.currentTarget;
        pressedBackdrop.current = false;
        if (dismiss) onClose();
      }}
    >
      {product && (
        <button
          type="button"
          className="observation-start-close"
          aria-label="設定を閉じる"
          onClick={onClose}
        >
          <X aria-hidden="true" size={30} />
        </button>
      )}
      {!product && (
        <div className="settings-heading">
          <h2 id="settings-title">設定</h2>
          <button type="button" onClick={onClose} aria-label="設定を閉じる">
            <X aria-hidden="true" size={22} />
          </button>
        </div>
      )}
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
                端末に保存 {preferences.deviceSaveEnabled ? "ON" : "OFF"}
              </button>
              {onTutorial && (
                <button
                  type="button"
                  className="observation-setting-button"
                  onClick={onTutorial}
                >
                  チュートリアルを見る
                </button>
              )}
            </div>
          </>
        )}
        {!preferences && onFuriganaChange && (
          <div className="sound-setting">
            <span>
              <BookOpenText aria-hidden="true" size={19} />
              ふりがな
            </span>
            <button aria-pressed={!!furigana} onClick={onFuriganaChange}>
              ふりがな {furigana ? "ON" : "OFF"}
            </button>
          </div>
        )}
        {!product && <SpeechSettings />}
        {!automaticStudyShare && (
          <ShareSection className={product ? "observation-share-setting" : "dictionary-check"}>
            {!product && <summary>絵の自動送信（研究用）</summary>}
            <div className="share-setting">
              <label className="share-consent">
                <input
                  type="checkbox"
                  checked={share.consent}
                  onChange={(event) => {
                    const next = {
                      ...loadShareConfig(),
                      consent: event.target.checked,
                    };
                    setShare(next);
                    saveShareConfig(next);
                    if (next.consent)
                      void flushShareQueue().then(refreshPending);
                  }}
                />
                {managedProductionShare
                  ? "保存した絵を研究用に自動で送る"
                  : "保存した絵と気づきのメモを研究のために送ることに同意します（おうちの人と確認してからONにしてください）"}
              </label>
              {photoSharing && (
                <label className="share-consent">
                  <input
                    type="checkbox"
                    aria-label={photoConsentLabel}
                    aria-describedby="share-photo-note"
                    checked={share.photoConsent === true}
                    onChange={(event) => {
                      const next = {
                        ...loadShareConfig(),
                        photoConsent: event.target.checked,
                      };
                      setShare(next);
                      saveShareConfig(next);
                      if (next.photoConsent)
                        void flushShareQueue().then(refreshPending);
                    }}
                  />
                  {photoConsentLabel}
                </label>
              )}
              {!product && !managedProductionShare && (
                <>
                  <label>
                    送信先URL（Apps Script）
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
                    トークン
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
                {`未送信 ${pending} 件。`}
                {managedProductionShare
                  ? "完成した絵（PNG）、線のデータ、動物と課題の名前、日時、端末内の記録IDを送ります。"
                  : "完成した絵（PNG）、線のデータ、動物と課題の名前、日時、気づきのメモ、端末内の記録IDを送ります。"}
                {!photoSharing && "写真や声は送られません。"}
              </p>
              {photoSharing && (
                <p id="share-photo-note" className="profile-setting-note">
                  オンにすると、これから撮影した写真を、スケッチを保存したときに研究用の Google Drive に送ります。おうちの人と確認してからオンにしてね。
                </p>
              )}
              {!product && (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      void flushShareQueue().then((sent) => {
                        refreshPending();
                        setShareNote(
                          sent > 0
                            ? `${sent}件を送信しました。受け取りはDriveで確認できます。`
                            : "送れる絵はありませんでした（未送信が無いか、通信できませんでした）。",
                        );
                      });
                    }}
                  >
                    いま送信を試す
                  </button>
                  {shareNote && <p role="status">{shareNote}</p>}
                </>
              )}
            </div>
          </ShareSection>
        )}
        {!product && (
          <>
            <OfflineStatus />
            {open && <RecognitionPreparation />}
            <StudyControls />
          </>
        )}
      </div>
      {!product && (
        <button className="settings-done" type="button" onClick={onClose}>
          体験に戻る
        </button>
      )}
    </dialog>
  );
}

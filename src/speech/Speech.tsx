import { useEffect, useState, useSyncExternalStore } from "react";
import { useI18n } from "../i18n/I18n";

let state: {
  enabled: boolean;
  rate: number;
  speaking: string;
  message: "" | "voiceUnavailable" | "playbackFailed";
} = { enabled: true, rate: 0.9, speaking: "", message: "" };
const listeners = new Set<() => void>();
let serial = 0;
const snapshot = () => state;
const subscribe = (fn: () => void) => {
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
};
function update(value: Partial<typeof state>) {
  state = { ...state, ...value };
  listeners.forEach((fn) => fn());
}
export function stopSpeech() {
  serial++;
  if (typeof speechSynthesis !== "undefined") speechSynthesis.cancel();
  update({ speaking: "" });
}
export function japaneseVoice(voices: SpeechSynthesisVoice[]) {
  return voices.find((v) => /^ja(?:-|_|$)/i.test(v.lang));
}
export function ReadAloud({ text, id }: { text: string; id: string }) {
  const { t } = useI18n();
  const s = useSyncExternalStore(subscribe, snapshot);
  const [available, setAvailable] = useState(false);
  useEffect(() => {
    setAvailable("speechSynthesis" in window);
    return stopSpeech;
  }, []);
  if (!available || !s.enabled) return null;
  return (
    <>
      <button
        className="text-button read-aloud"
        aria-pressed={s.speaking === id}
        onClick={() => {
          if (s.speaking === id) {
            stopSpeech();
            return;
          }
          stopSpeech();
          const voice = japaneseVoice(speechSynthesis.getVoices());
          if (!voice) {
            update({ message: "voiceUnavailable" });
            return;
          }
          const generation = ++serial,
            utterance = new SpeechSynthesisUtterance(text);
          utterance.lang = "ja-JP";
          utterance.voice = voice;
          utterance.rate = s.rate;
          utterance.onend = () => {
            if (serial === generation) update({ speaking: "" });
          };
          utterance.onerror = () => {
            if (serial === generation)
              update({
                speaking: "",
                message: "playbackFailed",
              });
          };
          update({ speaking: id, message: "" });
          speechSynthesis.speak(utterance);
        }}
      >
        {s.speaking === id ? "読み上げを止める" : "読み上げる"}
      </button>
      {s.message && (
        <p role="status" className="quiet-note">
          {t(`settings.speech.${s.message}`)}
        </p>
      )}
    </>
  );
}
export function SpeechSettings() {
  const { t } = useI18n();
  const s = useSyncExternalStore(subscribe, snapshot);
  return (
    <details className="speech-settings">
      <summary>{t("settings.speech.title")}</summary>
      <label>
        <input
          type="checkbox"
          checked={s.enabled}
          onChange={(e) => {
            stopSpeech();
            update({ enabled: e.target.checked });
          }}
        />
        {t("settings.speech.enabled")}
      </label>
      <label>
        {t("settings.speech.rate")}{" "}
        <select
          aria-label={t("settings.speech.rate")}
          value={s.rate}
          onChange={(e) => {
            stopSpeech();
            update({ rate: Number(e.target.value) });
          }}
        >
          <option value="0.7">{t("settings.speech.slow")}</option>
          <option value="0.9">{t("settings.speech.normal")}</option>
          <option value="1.1">{t("settings.speech.fast")}</option>
        </select>
      </label>
      <p className="quiet-note">{t("settings.speech.note")}</p>
      {s.message && <p role="status">{t(`settings.speech.${s.message}`)}</p>}
    </details>
  );
}

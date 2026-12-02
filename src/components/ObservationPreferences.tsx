import { useEffect, useId, useRef, useState } from "react";
import { ChevronDown, ChevronRight, X } from "lucide-react";
import { FuriganaProvider } from "../furigana/Furigana";
import {
  maximumAge,
  preferencesForAge,
  type Difficulty,
  type ObservationPreferences,
} from "../replica/preferences";
import "./observation-preferences.css";

const difficultyOptions = [
  { level: 1, label: "かんたん" },
  { level: 2, label: "ふつう" },
  { level: 3, label: "むずかしい" },
] as const satisfies ReadonlyArray<{ level: Difficulty; label: string }>;
const ages = Array.from({ length: maximumAge + 1 }, (_, age) => age);

export function ObservationPreferenceControls({
  preferences,
  onChange,
  startDesign = false,
}: {
  preferences: ObservationPreferences;
  onChange: (next: ObservationPreferences) => void;
  startDesign?: boolean;
}) {
  const agesId = useId();
  const difficultiesId = useId();
  const ageTrigger = useRef<HTMLButtonElement>(null);
  const difficultyTrigger = useRef<HTMLButtonElement>(null);
  const selectedAge = useRef<HTMLButtonElement>(null);
  const [openPicker, setOpenPicker] = useState<"age" | "difficulty">();
  const showAges = openPicker === "age";
  const showDifficulties = openPicker === "difficulty";
  const difficulty = preferences.difficulty ?? 1;
  const difficultyLabel = difficultyOptions[difficulty - 1].label;
  const ageLabel =
    preferences.age === undefined ? "年齢を選ぶ" : `${preferences.age}歳`;
  useEffect(() => {
    if (!showAges || !selectedAge.current) return;
    selectedAge.current.scrollIntoView({ block: "nearest" });
    selectedAge.current.focus({ preventScroll: true });
  }, [showAges]);

  return (
    <div
      className={`observation-preferences${startDesign ? " observation-start-controls" : ""}`}
    >
      <div className="observation-preference-row observation-age-row">
        {!startDesign && <span>年齢</span>}
        <button
          ref={ageTrigger}
          type="button"
          aria-label={ageLabel}
          aria-expanded={showAges}
          aria-controls={showAges ? agesId : undefined}
          onClick={() => setOpenPicker(showAges ? undefined : "age")}
        >
          {startDesign
            ? (preferences.age ?? <span className="observation-age-empty" />)
            : ageLabel}
          {!startDesign && <ChevronDown aria-hidden="true" size={16} />}
        </button>
        {startDesign && <span aria-hidden="true">歳</span>}
      </div>
      {showAges && (
        <div
          className="observation-picker-panel observation-age-list"
          role="group"
          aria-label="年齢"
          id={agesId}
        >
          {ages.map((age) => (
            <button
              key={age}
              ref={age === (preferences.age ?? 0) ? selectedAge : undefined}
              type="button"
              aria-pressed={preferences.age === age}
              onClick={() => {
                onChange(preferencesForAge(preferences, age));
                setOpenPicker(undefined);
                ageTrigger.current?.focus({ preventScroll: true });
              }}
            >
              {age}歳
            </button>
          ))}
        </div>
      )}
      <div className="observation-preference-row">
        <span>ふりがな</span>
        <button
          type="button"
          aria-label={`ふりがな ${preferences.furigana ? "ON" : "OFF"}`}
          aria-pressed={preferences.furigana}
          onClick={() =>
            onChange({ ...preferences, furigana: !preferences.furigana })
          }
        >
          {!startDesign && "ふりがな "}
          {preferences.furigana ? "ON" : "OFF"}
        </button>
      </div>
      <div
        className="observation-preference-row observation-difficulty-row"
        onKeyDown={(event) => {
          if (!showDifficulties || event.key !== "Escape") return;
          event.preventDefault();
          setOpenPicker(undefined);
          difficultyTrigger.current?.focus({ preventScroll: true });
        }}
      >
        <span>難易度</span>
        <button
          ref={difficultyTrigger}
          className="observation-difficulty-button"
          type="button"
          aria-label={`難易度 ${difficultyLabel}`}
          aria-expanded={showDifficulties}
          aria-controls={showDifficulties ? difficultiesId : undefined}
          onClick={() => {
            setOpenPicker(showDifficulties ? undefined : "difficulty");
            difficultyTrigger.current?.focus({ preventScroll: true });
          }}
        >
          {difficultyLabel}
        </button>
        {showDifficulties && (
          <div
            className="observation-picker-panel observation-difficulty-options"
            role="group"
            aria-label="難易度"
            id={difficultiesId}
          >
            {difficultyOptions.map(({ level, label }) => (
              <button
                key={level}
                type="button"
                aria-pressed={level === difficulty}
                onClick={() => {
                  onChange({ ...preferences, difficulty: level });
                  setOpenPicker(undefined);
                  difficultyTrigger.current?.focus({ preventScroll: true });
                }}
              >
                {label}
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export function StartPreferencesDialog({
  preferences,
  onCancel,
  onStart,
}: {
  preferences: ObservationPreferences;
  onCancel: () => void;
  onStart: (settings: ObservationPreferences) => void;
}) {
  const [draft, setDraft] = useState<ObservationPreferences>(() =>
    preferences.age === undefined
      ? { ...preferences, age: 10, difficulty: preferences.difficulty ?? 1 }
      : preferences,
  );
  const dialog = useRef<HTMLDialogElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const title = useId();
  useEffect(() => {
    const modal = dialog.current;
    if (modal && !modal.open) {
      modal.showModal();
      heading.current?.focus({ preventScroll: true });
    }
  }, []);

  function cancel() {
    dialog.current?.close();
    onCancel();
  }

  return (
    <FuriganaProvider enabled={draft.furigana}>
      <dialog
        ref={dialog}
        aria-labelledby={title}
        className="observation-start-dialog"
        onCancel={(event) => {
          event.preventDefault();
          cancel();
        }}
      >
        <button
          type="button"
          className="observation-start-close"
          aria-label="閉じる"
          onClick={cancel}
        >
          <X aria-hidden="true" size={42} strokeWidth={2} />
        </button>
        <div className="observation-start-panel">
          <h2 id={title} ref={heading} tabIndex={-1}>
            あなたの年齢を教えてください。
          </h2>
          <p>※難易度がカスタマイズされます。</p>
          <ObservationPreferenceControls
            preferences={draft}
            onChange={setDraft}
            startDesign
          />
          <button
            type="button"
            className="observation-primary"
            onClick={() => onStart(draft)}
          >
            決定！
            <ChevronRight aria-hidden="true" size={20} strokeWidth={2.6} />
          </button>
        </div>
      </dialog>
    </FuriganaProvider>
  );
}

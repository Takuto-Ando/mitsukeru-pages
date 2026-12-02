import { useEffect, useId, useRef, useState } from "react";
import { X } from "lucide-react";
import { downloadBlob } from "../notebook/download";
import questions from "./questions.json";
import {
  saveSurveyResponse,
  surveyResponsesJson,
  type Questionnaire,
  type SurveyAnswer,
  type SurveyQuestion,
} from "./responses";
import "./survey.css";

const questionnaire = questions as Questionnaire;

export default function SurveyDialog({ onClose }: { onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const title = useRef<HTMLHeadingElement>(null);
  const titleId = useId();
  const formId = useId();
  const [answers, setAnswers] = useState<Record<string, SurveyAnswer>>({});
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const element = dialog.current;
    if (element && !element.open) element.showModal();
    title.current?.focus({ preventScroll: true });
  }, []);

  function close() {
    dialog.current?.close();
    onClose();
  }

  const filledAnswers = Object.fromEntries(
    Object.entries(answers).filter(([, answer]) =>
      typeof answer === "string" ? answer.trim().length > 0 : answer.length > 0,
    ),
  );
  const canSave = !saved && Object.keys(filledAnswers).length > 0;

  return (
    <dialog
      ref={dialog}
      className="settings-dialog in-app-survey"
      aria-labelledby={titleId}
      onCancel={(event) => {
        event.preventDefault();
        close();
      }}
    >
      <div className="settings-heading">
        <h2 id={titleId} ref={title} tabIndex={-1}>
          アンケート
        </h2>
        <button type="button" onClick={close} aria-label="マイページに戻る">
          <X aria-hidden="true" size={22} />
        </button>
      </div>
      <form
        id={formId}
        className="settings-content in-app-survey-content"
        onSubmit={(event) => {
          event.preventDefault();
          if (!canSave) return;
          setError("");
          try {
            saveSurveyResponse(questionnaire, filledAnswers);
            setSaved(true);
          } catch {
            setError("保存できませんでした。もういちどためしてね。");
          }
        }}
      >
        {questionnaire.placeholderNote && (
          <p>{questionnaire.placeholderNote}</p>
        )}
        <p>答えたい質問だけで大丈夫。答えはこの端末に残るよ。</p>
        {questionnaire.questions.some(({ type }) => type === "text") && (
          <p>名前や連絡先は書かないでね。</p>
        )}
        {questionnaire.questions.map((question) => (
          <QuestionField
            key={question.id}
            question={question}
            answer={
              Object.hasOwn(answers, question.id)
                ? answers[question.id]
                : undefined
            }
            disabled={saved}
            onChange={(answer) =>
              setAnswers((current) => ({ ...current, [question.id]: answer }))
            }
          />
        ))}
      </form>
      <div className="in-app-survey-footer">
        <div role="status">{saved && "答えを保存したよ。"}</div>
        {error && <p role="alert">{error}</p>}
        <div className="in-app-survey-actions">
          <button
            className="text-button"
            type="button"
            onClick={() => {
              setError("");
              try {
                downloadBlob(
                  new Blob([surveyResponsesJson()], {
                    type: "application/json",
                  }),
                  "zooketch-survey.json",
                );
              } catch {
                setError("答えを書き出せませんでした。");
              }
            }}
          >
            JSONで書き出す
          </button>
          <button
            className="settings-done"
            type="submit"
            form={formId}
            disabled={!canSave}
          >
            答えを保存する
          </button>
        </div>
      </div>
    </dialog>
  );
}

function QuestionField({
  question,
  answer,
  disabled,
  onChange,
}: {
  question: SurveyQuestion;
  answer: SurveyAnswer | undefined;
  disabled: boolean;
  onChange: (answer: SurveyAnswer) => void;
}) {
  const id = useId();
  const selected = Array.isArray(answer) ? answer : [];
  return (
    <fieldset className="in-app-survey-question" disabled={disabled}>
      <legend id={id}>{question.text}</legend>
      {question.type === "text" ? (
        <textarea
          rows={3}
          aria-labelledby={id}
          value={typeof answer === "string" ? answer : ""}
          onChange={(event) => onChange(event.currentTarget.value)}
        />
      ) : (
        <div className="in-app-survey-choices" data-type={question.type}>
          {question.options.map((option) => (
            <label key={option.id}>
              <input
                type={question.type === "multiple" ? "checkbox" : "radio"}
                name={id}
                value={option.id}
                aria-label={option.label}
                checked={
                  question.type === "multiple"
                    ? selected.includes(option.id)
                    : answer === option.id
                }
                onChange={(event) => {
                  if (question.type === "multiple") {
                    onChange(
                      event.currentTarget.checked
                        ? [...selected, option.id]
                        : selected.filter((value) => value !== option.id),
                    );
                  } else {
                    onChange(option.id);
                  }
                }}
              />
              {"face" in option && (
                <span aria-hidden="true" className="in-app-survey-face">
                  {option.face}
                </span>
              )}
              <span>{option.label}</span>
            </label>
          ))}
        </div>
      )}
    </fieldset>
  );
}

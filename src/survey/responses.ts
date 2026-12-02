type Option = { id: string; label: string };

export type SurveyQuestion = { id: string; text: string } & (
  | { type: "text" }
  | { type: "single" | "multiple"; options: Option[] }
  | { type: "rating"; options: (Option & { face: string })[] }
);

export type Questionnaire = {
  id: string;
  version: number;
  placeholderNote?: string;
  questions: SurveyQuestion[];
};

export type SurveyAnswer = string | string[];
type SurveyAnswers = Record<string, SurveyAnswer>;
type SurveyResponse = {
  id: string;
  recordedAt: string;
  questionnaire: Questionnaire;
  answers: SurveyAnswers;
};

const responsePrefix = "zooketch-inapp-survey-v1:";

export function saveSurveyResponse(
  questionnaire: Questionnaire,
  answers: SurveyAnswers,
) {
  const id =
    globalThis.crypto?.randomUUID?.() ??
    `${Date.now()}-${Math.random().toString(36).slice(2)}`;
  const response: SurveyResponse = {
    id,
    recordedAt: new Date().toISOString(),
    questionnaire,
    answers,
  };
  // Separate keys let tabs save independently without replacing other answers.
  localStorage.setItem(responsePrefix + id, JSON.stringify(response));
}

export function surveyResponsesJson() {
  const responses: SurveyResponse[] = [];
  for (const key of Object.keys(localStorage)) {
    if (!key.startsWith(responsePrefix)) continue;
    const value = localStorage.getItem(key);
    if (value !== null) responses.push(JSON.parse(value) as SurveyResponse);
  }
  responses.sort((a, b) => a.recordedAt.localeCompare(b.recordedAt));
  return JSON.stringify(
    { format: "zooketch-inapp-survey", version: 1, responses },
    null,
    2,
  );
}

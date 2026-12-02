import { isStoredStrokeList, isStoredStyleList } from "./storedStrokes";
import type { Stroke, StrokeStyle } from "../types";

const draftKey = "zooketch-drafts-v1";
type Draft = { strokes: Stroke[]; styles?: (StrokeStyle | null)[] };

function readDrafts(): Record<string, unknown> {
  const stored: unknown = JSON.parse(localStorage.getItem(draftKey) ?? "{}");
  if (!stored || typeof stored !== "object" || Array.isArray(stored))
    throw new Error("下書きの保存形式を確認できませんでした。");
  return stored as Record<string, unknown>;
}

export function loadDraft(id: string): Draft | undefined {
  try {
    const drafts = readDrafts();
    if (!Object.hasOwn(drafts, id)) return;
    const raw = drafts[id] as Partial<Draft> | null;
    if (!isStoredStrokeList(raw?.strokes)) return;
    return {
      strokes: raw.strokes,
      styles: isStoredStyleList(raw.styles) ? raw.styles : undefined,
    };
  } catch {
    return undefined;
  }
}

export function saveDraft(id: string, draft: Draft) {
  localStorage.setItem(
    draftKey,
    JSON.stringify({ ...readDrafts(), [id]: draft }),
  );
}

export function removeDraft(id: string) {
  const drafts = readDrafts();
  if (!Object.hasOwn(drafts, id)) return;
  delete drafts[id];
  localStorage.setItem(draftKey, JSON.stringify(drafts));
}

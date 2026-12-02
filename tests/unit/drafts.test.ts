import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { loadDraft, removeDraft, saveDraft } from "../../src/drawing/drafts";

const key = "zooketch-drafts-v1";
const draft = { strokes: [[{ x: 10, y: 20 }]], styles: [null] };
let storage: Map<string, string>;
const setItem = vi.fn((key: string, value: string) => storage.set(key, value));

beforeEach(() => {
  storage = new Map();
  setItem.mockClear();
  vi.stubGlobal("localStorage", {
    getItem: (key: string) => storage.get(key),
    setItem,
  });
});

afterEach(() => vi.unstubAllGlobals());

it("旧形式の下書きを読み、壊れた別の課題の値を残したまま更新する", () => {
  const original = { giraffe: draft, goat: { strokes: [null] } };
  storage.set(key, JSON.stringify(original));
  expect(loadDraft("giraffe")).toEqual(draft);
  expect(loadDraft("goat")).toBeUndefined();
  saveDraft("hippo", draft);
  removeDraft("giraffe");
  expect(JSON.parse(storage.get(key)!)).toEqual({
    goat: original.goat,
    hippo: draft,
  });
});

it.each(["null", "[]", "{"])("壊れた保存全体 %s を上書きしない", (value) => {
  storage.set(key, value);
  expect(loadDraft("giraffe")).toBeUndefined();
  expect(() => saveDraft("giraffe", draft)).toThrow();
  expect(storage.get(key)).toBe(value);
});

it("容量不足による更新と削除の失敗を呼び出し元に返す", () => {
  const original = JSON.stringify({ giraffe: draft });
  storage.set(key, original);
  const error = new DOMException("Storage full", "QuotaExceededError");
  setItem.mockImplementationOnce(() => {
    throw error;
  });
  expect(() => saveDraft("hippo", draft)).toThrow(error);
  setItem.mockImplementationOnce(() => {
    throw error;
  });
  expect(() => removeDraft("giraffe")).toThrow(error);
  expect(storage.get(key)).toBe(original);
});

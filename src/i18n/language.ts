import type { Language } from "./messages";

const storageKey = "zooketch-language-v1";

export function loadLanguage(): Language {
  try {
    const language = localStorage.getItem(storageKey);
    if (language === "ja" || language === "en" || language === "zh")
      return language;
  } catch {
    // 保存領域を利用できない端末では日本語で開始する。
  }
  return "ja";
}

export function saveLanguage(language: Language): void {
  try {
    localStorage.setItem(storageKey, language);
  } catch {
    // 保存できない場合も、現在の画面では選択した言語を使う。
  }
}

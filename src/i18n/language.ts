export type Language = "ja" | "en" | "zh-Hans";

const languageKey = "zooketch-language-v1";

export function loadLanguage(): Language {
  try {
    const saved = localStorage.getItem(languageKey);
    if (saved === "en" || saved === "zh-Hans") return saved;
  } catch {
    // Language can still be changed for this session.
  }
  return "ja";
}

export function saveLanguage(language: Language) {
  try {
    localStorage.setItem(languageKey, language);
  } catch {
    // Keep the selected language for this session.
  }
}

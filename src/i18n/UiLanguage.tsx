/** @jsxImportSource react */
import { createContext, useContext, useState, type ReactNode } from "react";
import { loadLicensedTypography } from "../typography";
import { saveLanguage, type Language } from "./language";

export type UiLocale = {
  language: Language;
  translate: (text: string) => string;
};

export const japaneseLocale: UiLocale = {
  language: "ja",
  translate: (text) => text,
};

export async function prepareUiLocale(language: Language): Promise<UiLocale> {
  if (language === "ja") return japaneseLocale;
  const { prepareTranslations } = await import("./translations");
  return { language, translate: await prepareTranslations(language) };
}

export function applyUiLanguage(language: Language) {
  document.documentElement.lang = language;
  document.title = language === "ja" ? "ズーケッチ" : "Zooketch";
  if (language === "ja")
    loadLicensedTypography(import.meta.env.VITE_ADOBE_FONTS_KIT_ID);
}

const UiLanguageContext = createContext<
  UiLocale & {
    setLanguage?: (language: Language) => Promise<void>;
  }
>(japaneseLocale);

export function UiLanguageProvider({
  initial,
  children,
}: {
  initial: UiLocale;
  children: ReactNode;
}) {
  const [locale, setLocale] = useState(initial);
  async function setLanguage(language: Language) {
    if (language === locale.language) return;
    const next = await prepareUiLocale(language);
    applyUiLanguage(language);
    saveLanguage(language);
    setLocale(next);
  }
  return (
    <UiLanguageContext.Provider value={{ ...locale, setLanguage }}>
      {children}
    </UiLanguageContext.Provider>
  );
}

export function useUiLanguage() {
  return useContext(UiLanguageContext);
}

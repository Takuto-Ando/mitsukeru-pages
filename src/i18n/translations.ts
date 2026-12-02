import { animalMessages } from "./animals";
import { messages, templates } from "./messages";
import type { Language } from "./language";
import "./localized.css";

type TranslatedLanguage = Exclude<Language, "ja">;
const dictionary = { ...messages, ...animalMessages };
const fields = /(\{[a-z]+\})/gi;

const messagePatterns = Object.entries(templates).map(
  ([source, translation]) => {
    const names: string[] = [];
    const expression = source.split(fields).map((part) => {
      if (part.startsWith("{")) {
        names.push(part.slice(1, -1));
        return "(.+?)";
      }
      return part.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    });
    return {
      match: new RegExp(`^${expression.join("")}$`, "u"),
      names,
      translation,
    };
  },
);

export function createTranslator(language: TranslatedLanguage) {
  const column = language === "en" ? 0 : 1;
  const exact = (text: string) =>
    Object.hasOwn(dictionary, text) ? dictionary[text][column] : undefined;
  const term = (text: string) => {
    const translation = exact(text);
    if (translation !== undefined) return translation;
    const separator = text.indexOf("の");
    if (separator === -1) return undefined;
    const name = text.slice(0, separator);
    const part = exact(text.slice(separator + 1));
    if (part === undefined || !Object.hasOwn(animalMessages, name))
      return undefined;
    const animal = animalMessages[name][column];
    return language === "en"
      ? `${part} of the ${animal}`
      : `${animal}的${part}`;
  };
  return (source: string) => {
    const text = source.trim();
    if (!text) return source;
    let translated = exact(text);
    if (translated === undefined) {
      for (const { match, names, translation } of messagePatterns) {
        const captures = text.match(match);
        if (!captures) continue;
        translated = translation[column].replace(
          /\{([a-z]+)\}/gi,
          (_, name: string) => {
            const value = captures[names.indexOf(name) + 1];
            return term(value) ?? value;
          },
        );
        break;
      }
    }
    translated ??= term(text);
    return translated === undefined || source === text
      ? (translated ?? source)
      : source.replace(text, () => translated!);
  };
}

export async function prepareTranslations(language: TranslatedLanguage) {
  const family =
    language === "en" ? "Zooketch Rounded Latin" : "Zooketch Rounded SC";
  if ("fonts" in document) {
    // Paint the translated screen after its local webfont is ready. The
    // family list provides a system rounded font if the file cannot load.
    await document.fonts.load(`700 16px "${family}"`).catch(() => {});
  }
  return createTranslator(language);
}

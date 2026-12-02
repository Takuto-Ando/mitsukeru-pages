import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { FuriganaProvider } from "../../src/furigana/Furigana";
import { jsx } from "../../src/furigana/runtime/jsx-runtime";
import { I18nProvider, useI18n } from "../../src/i18n/I18n";
import { loadLanguage, saveLanguage } from "../../src/i18n/language";
import { translate } from "../../src/i18n/messages";

beforeEach(() => {
  const values = new Map<string, string>();
  vi.stubGlobal("localStorage", {
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => values.set(key, value),
  });
});
afterEach(() => vi.unstubAllGlobals());

test("言語の保存値が空・未対応・利用不可の場合は日本語で開始する", () => {
  expect(loadLanguage()).toBe("ja");
  localStorage.setItem("zooketch-language-v1", "invalid");
  expect(loadLanguage()).toBe("ja");
  vi.stubGlobal("localStorage", undefined);
  expect(() => saveLanguage("zh")).not.toThrow();
  expect(loadLanguage()).toBe("ja");
});

test("未翻訳のメッセージは日本語にフォールバックして値を埋め込む", () => {
  const text = "2件を送信しました。受け取りはDriveで確認できます。";
  expect(translate("en", "settings.share.sent", { count: 2 })).toBe(text);
  expect(translate("zh", "settings.share.sent", { count: 2 })).toBe(text);
});

test.each([
  ["ja", true, true],
  ["ja", false, false],
  ["en", true, false],
  ["zh", true, false],
] as const)(
  "保存した言語 %s でふりがな設定が %s のときの表示",
  (language, enabled, ruby) => {
    saveLanguage(language);
    expect(loadLanguage()).toBe(language);

    function Label() {
      const { t } = useI18n();
      return jsx("p", { children: t("settings.difficulty") });
    }

    const markup = renderToStaticMarkup(
      createElement(I18nProvider, {
        children: createElement(FuriganaProvider, {
          enabled: false,
          children: createElement(FuriganaProvider, {
            enabled,
            children: createElement(Label),
          }),
        }),
      }),
    );
    if (ruby) expect(markup).toContain("<ruby");
    else expect(markup).toBe("<p>難易度</p>");
  },
);

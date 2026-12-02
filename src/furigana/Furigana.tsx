/** @jsxImportSource react */
import {
  createContext,
  useContext,
  type CSSProperties,
  type ReactNode,
} from "react";
import { furiganaSegments } from "./tokenize";
import { useUiLanguage } from "../i18n/UiLanguage";

// 子ども向けのふりがな表示。設定は App が持ち、Context 経由で各画面に届く。
const FuriganaContext = createContext(true);
const kanji = /[\p{Script=Han}々]/u;

export function FuriganaProvider({
  enabled,
  children,
}: {
  enabled: boolean;
  children: ReactNode;
}) {
  return (
    <FuriganaContext.Provider value={enabled}>
      {children}
    </FuriganaContext.Provider>
  );
}

export function useFuriganaEnabled(): boolean {
  const enabled = useContext(FuriganaContext);
  return useUiLanguage().language === "ja" && enabled;
}

const STORAGE_KEY = "zooketch-furigana-v1";

export function loadFurigana(): boolean {
  try {
    return localStorage.getItem(STORAGE_KEY) !== "0";
  } catch {
    return true;
  }
}

export function saveFurigana(enabled: boolean): void {
  try {
    localStorage.setItem(STORAGE_KEY, enabled ? "1" : "0");
  } catch {
    // 保存できなくても表示の切り替え自体は有効にする。
  }
}

/** テキストをふりがな付きのノード列に変換する。 */
export function furiganaNodes(text: string): ReactNode[] {
  return furiganaSegments(text).map((segment, index) =>
    segment.reading ? (
      <ruby
        key={index}
        data-reading={segment.reading}
        style={
          {
            "--ruby-fit":
              (0.96 * Array.from(segment.text).length) /
              Array.from(segment.reading).length,
          } as CSSProperties
        }
      >
        {segment.text}
        <rt aria-hidden="true" data-reading={segment.reading} />
      </ruby>
    ) : (
      segment.text
    ),
  );
}

/** ふりがな対象のテキストを表示するコンポーネント。OFF のときは素の文字列。 */
export function Furi({
  text,
  label = true,
}: {
  text: string;
  label?: boolean;
}) {
  const enabled = useFuriganaEnabled();
  const { translate } = useUiLanguage();
  if (!enabled || !kanji.test(text)) return <>{translate(text)}</>;
  return (
    <span aria-label={label ? text : undefined}>{furiganaNodes(text)}</span>
  );
}

/** Keep the phrase's Figma emphasis when live lettering replaces SVG text. */
export function HighlightedFuri({
  text,
  highlights,
}: {
  text: string;
  highlights?: readonly string[];
}) {
  const { translate } = useUiLanguage();
  const message = translate(text);
  const terms = highlights?.filter(Boolean).map(translate);
  if (!terms?.length) return <Furi text={text} />;
  const escaped = terms.map((term) =>
    term.replace(/[.*+?^$\{\}()|[\]\\]/g, "\\$&"),
  );
  const chunks = message.split(new RegExp("(" + escaped.join("|") + ")", "g"));

  return (
    <span aria-label={message}>
      {chunks.map((chunk, index) =>
        index % 2 ? (
          <span key={index} className="pitsune-text-highlight">
            <Furi text={chunk} label={false} />
          </span>
        ) : (
          <Furi key={index} text={chunk} label={false} />
        ),
      )}
    </span>
  );
}

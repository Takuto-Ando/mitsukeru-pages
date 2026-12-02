import type { CSSProperties, ReactNode } from "react";
import { HighlightedFuri } from "../furigana/Furigana";
import { useUiLanguage } from "../i18n/UiLanguage";

export function BubbleLine({
  text,
  children,
  highlights,
}: {
  text: string;
  children?: ReactNode;
  highlights?: readonly string[];
}) {
  const { translate } = useUiLanguage();
  const characters = Array.from(translate(text)).length;
  return (
    <span className="bubble-line">
      <span
        className="bubble-line-text"
        data-tight={characters >= 10 || undefined}
        style={
          {
            "--bubble-characters": characters || 1,
          } as CSSProperties
        }
      >
        {children ?? <HighlightedFuri text={text} highlights={highlights} />}
      </span>
    </span>
  );
}

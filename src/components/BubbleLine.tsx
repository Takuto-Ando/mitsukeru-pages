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
  const message = translate(text);
  const characters = Array.from(message).length;
  return (
    <span className="bubble-line">
      <span
        key={message}
        className="bubble-line-text"
        data-tight={characters >= 12 || undefined}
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

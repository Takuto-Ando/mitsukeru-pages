import { HighlightedFuri, useFuriganaEnabled } from "../furigana/Furigana";

export function CardLettering({
  text,
  src,
  className,
  lines,
  highlights,
}: {
  text: string;
  src?: string;
  className?: string;
  lines?: readonly string[];
  highlights?: readonly string[];
}) {
  const annotated = useFuriganaEnabled() && /[\p{Script=Han}々]/u.test(text);
  if (
    src &&
    import.meta.env.VITE_LEGACY_EDITIONS === "1" &&
    !annotated &&
    !lines?.length
  ) {
    return <img src={src} alt={text} className={className} />;
  }
  return (
    <span className={["card-lettering", className].filter(Boolean).join(" ")}>
      {src && <img src={src} alt="" aria-hidden="true" />}
      <span className="card-lettering-text">
        {lines ? (
          lines.map((line) => (
            <span className="entry-caption-line" key={line}>
              <HighlightedFuri text={line} highlights={highlights} />
            </span>
          ))
        ) : (
          <HighlightedFuri text={text} highlights={highlights} />
        )}
      </span>
    </span>
  );
}

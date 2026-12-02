import { useEffect, useRef, type CSSProperties } from "react";
import { playConfetti } from "../components/confetti";
import { Furi } from "../furigana/Furigana";
import type { AreaCompletion } from "./areaCompletion";
import "./area-celebration.css";

export function AreaCelebration({
  completion,
  onEnd,
}: {
  completion?: AreaCompletion;
  onEnd: () => void;
}) {
  const layer = useRef<HTMLDivElement>(null);
  const displayMs = completion?.allAreas ? 2700 : 2000;

  useEffect(() => {
    if (!completion || !layer.current) return;
    const stop = playConfetti(layer.current, {
      count: completion.allAreas ? 128 : 48,
      className: "area-celebration-confetti",
      duration: completion.allAreas ? 2.05 : 1.5,
    });
    const timer = window.setTimeout(onEnd, displayMs);
    return () => {
      stop?.();
      window.clearTimeout(timer);
    };
  }, [completion, displayMs, onEnd]);

  return (
    <div
      className="area-celebration"
      ref={layer}
      role="status"
      aria-atomic="true"
    >
      {completion && (
        <div
          className="area-celebration-message"
          data-all-areas={completion.allAreas}
          style={
            { "--area-celebration-duration": `${displayMs}ms` } as CSSProperties
          }
        >
          <Furi text={completion.areaName} />
          <strong>
            {completion.allAreas
              ? "ぜんエリア コンプリート！"
              : "コンプリート！"}
          </strong>
        </div>
      )}
    </div>
  );
}

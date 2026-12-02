import { useLayoutEffect, useRef } from "react";
import { DifficultyPill } from "./DifficultyPill";
import type { Difficulty } from "../content/taskDifficulty";
import { fitTextLine } from "./fitTextLine";
import { ZooCardSummary } from "./ZooCardSummary";
import { figmaSketchCard } from "../content/figmaSketchCards";
import "./sketch-result-card.css";

export function SketchResultCardFooter({
  title,
  taskId,
  regionCount,
  summary,
  difficulty,
}: {
  title: string;
  taskId?: string;
  regionCount: number;
  summary?: string;
  difficulty?: Difficulty;
}) {
  const headingRef = useRef<HTMLHeadingElement>(null);
  const titleRef = useRef<HTMLSpanElement>(null);
  const headingText = figmaSketchCard(taskId)?.title ?? title;

  useLayoutEffect(() => {
    const heading = headingRef.current;
    const text = titleRef.current;
    if (!heading || !text) return;

    const fitTitle = () => fitTextLine(text, heading.clientWidth);

    fitTitle();
    let frame = 0;
    const observer = new ResizeObserver(() => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(fitTitle);
    });
    observer.observe(heading);
    document.fonts.addEventListener("loadingdone", fitTitle);
    return () => {
      observer.disconnect();
      document.fonts.removeEventListener("loadingdone", fitTitle);
      cancelAnimationFrame(frame);
    };
  }, [headingText]);

  return (
    <div className="sketch-result-card-footer">
      <div className="sketch-result-card-heading">
        <h2 ref={headingRef}>
          <span ref={titleRef}>{headingText}</span>
        </h2>
        <DifficultyPill
          taskId={taskId}
          regionCount={regionCount}
          level={difficulty}
        />
      </div>
      {summary && (
        <ZooCardSummary
          className="sketch-result-card-copy observation-card-description"
          text={summary}
          fitLines
        />
      )}
    </div>
  );
}

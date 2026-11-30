import { useLayoutEffect, useRef } from "react";
import { DifficultyPill } from "./DifficultyPill";
import type { Difficulty } from "../content/taskDifficulty";
import { fitTextLine } from "./fitTextLine";
import { ZooCardSummary } from "./ZooCardSummary";
import {
  figmaSketchCard,
  figmaSketchHeading,
} from "../content/figmaSketchCards";
import { assetPath } from "../content/artwork";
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
  const design = figmaSketchCard(taskId);
  const figma = design && figmaSketchHeading(design);

  useLayoutEffect(() => {
    const heading = headingRef.current;
    const text = titleRef.current;
    if (!heading || !text) return;

    const fitTitle = () =>
      fitTextLine(text, heading.getBoundingClientRect().width);

    fitTitle();
    let frame = 0;
    const observer = new ResizeObserver(() => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(fitTitle);
    });
    observer.observe(heading);
    observer.observe(text);
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
    };
  }, [design, title]);

  return (
    <div className="sketch-result-card-footer">
      <div className="sketch-result-card-heading" style={figma?.style}>
        {figma ? (
          <h2
            className="sketch-result-figma-title"
            aria-label={design?.title ?? title}
          >
            <img
              src={assetPath(figma.artwork)}
              alt=""
              width={figma.width}
              height={figma.height}
            />
          </h2>
        ) : (
          <h2 ref={headingRef}>
            <span ref={titleRef}>{title}</span>
          </h2>
        )}
        <DifficultyPill
          taskId={taskId}
          regionCount={regionCount}
          level={difficulty}
        />
      </div>
      {summary && (
        <ZooCardSummary className="sketch-result-card-copy" text={summary} />
      )}
    </div>
  );
}

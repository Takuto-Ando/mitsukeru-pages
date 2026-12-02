import { useLayoutEffect, useRef } from "react";
import { DifficultyPill } from "./DifficultyPill";
import type { Difficulty } from "../content/taskDifficulty";
import { fitTextLine } from "./fitTextLine";
import { ZooCardSummary } from "./ZooCardSummary";
import { figmaSketchCard } from "../content/figmaSketchCards";
import { useUiLanguage } from "../i18n/UiLanguage";
import "./sketch-result-card.css";

export function ObservationCardTitle({ title }: { title: string }) {
  const { translate } = useUiLanguage();
  const headingRef = useRef<HTMLHeadingElement>(null);
  const titleRef = useRef<HTMLSpanElement>(null);
  const headingText = translate(title);

  useLayoutEffect(() => {
    const heading = headingRef.current;
    const text = titleRef.current;
    if (!heading || !text) return;

    const fitTitle = () => fitTextLine(text, heading.clientWidth);

    fitTitle();
    // A dialog can be display:none when the title mounts. Fit it before the
    // first painted frame once the dialog opens and has a measurable width.
    const observer = new ResizeObserver(fitTitle);
    observer.observe(heading);
    document.fonts.addEventListener("loadingdone", fitTitle);
    return () => {
      observer.disconnect();
      document.fonts.removeEventListener("loadingdone", fitTitle);
    };
  }, [headingText]);

  return (
    <h2 ref={headingRef}>
      <span ref={titleRef}>{headingText}</span>
    </h2>
  );
}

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
  return (
    <div className="sketch-result-card-footer">
      <div className="sketch-result-card-heading">
        <ObservationCardTitle title={figmaSketchCard(taskId)?.title ?? title} />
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

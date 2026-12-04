import { ChevronRight, Sparkles } from "lucide-react";
import { useEffect, type CSSProperties, type ReactNode } from "react";
import { CardLettering } from "./CardLettering";
import { DifficultyPill } from "./DifficultyPill";
import { Furi } from "../furigana/Furigana";
import { assetPath } from "../content/artwork";
import { challengeTitle } from "../content/challengeTitle";
import type { Difficulty } from "../content/taskDifficulty";
import { useUiLanguage } from "../i18n/UiLanguage";
import { useSceneAdvance, useSceneExit } from "./useExitMotion";
import "./sketch-scene.css";

export function PhotoCelebration({
  onContinue,
}: {
  taskId?: string;
  onContinue?: () => void;
}) {
  return <Celebration message="ステキな写真だね！" onContinue={onContinue} />;
}

export function PitsunePraise({
  message,
  albumName,
  children,
  onContinue,
  leaving,
  onExit,
}: {
  message: string;
  albumName?: string;
  children?: ReactNode;
  onContinue: () => void;
  leaving: boolean;
  onExit: () => void;
}) {
  const leave = useSceneAdvance(onContinue);
  useSceneExit(leaving, onExit);
  useEffect(() => {
    if (leaving) return;
    const timer = window.setTimeout(leave, albumName ? 2800 : 1600);
    return () => window.clearTimeout(timer);
  }, [albumName, leave, leaving]);
  return (
    <Celebration
      message={message}
      purpose={albumName ? "album" : "sketch"}
      title={albumName}
      leaving={leaving}
      onContinue={leave}
    >
      {children}
    </Celebration>
  );
}

function Celebration({
  message,
  title,
  purpose,
  children,
  onContinue,
  leaving,
}: {
  message: string;
  title?: string;
  purpose?: "sketch" | "album";
  children?: ReactNode;
  onContinue?: () => void;
  leaving?: boolean;
}) {
  return (
    <section
      className="design3-photo-celebration"
      data-purpose={purpose}
      data-figma-node={purpose === "album" ? "951-9662" : undefined}
      data-leaving={leaving || undefined}
      inert={leaving}
      role="status"
    >
      <p>
        {title && (
          <>
            <Furi text={title} />
            <br />
          </>
        )}
        {purpose ? <Furi text={message} /> : message}
      </p>
      <div className="design3-celebration-mascot">
        <img
          alt=""
          src={assetPath("illustrations/pdf-design/pitsune-photo-cheer.svg")}
        />
        {(["left", "right"] as const).map((side) => (
          <img
            key={side}
            alt=""
            className="photo-celebration-stars"
            data-side={side}
            src={assetPath(
              `illustrations/pdf-design/pitsune-${purpose ? "sketch" : "cheer"}-stars-${side}.svg`,
            )}
          />
        ))}
      </div>
      {children}
      {onContinue && (
        <button
          type="button"
          className="photo-celebration-tap"
          aria-label={purpose === "sketch" ? "スケッチの結果を見る" : "つぎへ"}
          autoFocus={purpose === "album"}
          onClick={onContinue}
          onKeyDown={
            purpose === "album"
              ? (event) => {
                  if (event.key === "Escape") onContinue();
                }
              : undefined
          }
        />
      )}
    </section>
  );
}

export function PhotoSparkle() {
  return (
    <span className="photo-sparkle" aria-hidden="true">
      <Sparkles size={21} /> きらりん！
    </span>
  );
}

export function PhotoRecognitionGuide() {
  return (
    <img
      className="design3-camera-guides photo-recognition-guide"
      alt=""
      src={assetPath("figma/entry/camera-guides.svg")}
    />
  );
}

export function ChallengeIntro({
  taskId,
  animal,
  part,
  regionCount,
  difficulty,
  onStart,
  tapAnywhere = false,
  tapLabel = "描きはじめる",
  autoAdvance = false,
  sceneMotion = false,
  leaving = false,
  onExit = () => {},
}: {
  taskId: string;
  animal: string;
  part: string;
  regionCount: number;
  difficulty?: Difficulty;
  onStart: () => void;
  tapAnywhere?: boolean;
  tapLabel?: string;
  autoAdvance?: boolean;
  sceneMotion?: boolean;
  leaving?: boolean;
  onExit?: () => void;
}) {
  const { language, translate } = useUiLanguage();
  const title = challengeTitle(taskId, animal, part);
  const twoLines = taskId === "meerkat-claws" && language === "ja";
  const topLine = twoLines ? `${animal}の` : title;
  const characters = Array.from(translate(topLine)).length;
  const widthInEm =
    language === "en" ? Math.max(1, characters * 0.62) : characters;

  const titleSize = {
    "--challenge-title-size": `calc(min(82vw, 328px) / ${widthInEm})`,
  } as CSSProperties;
  const leave = useSceneAdvance(onStart);
  useSceneExit(leaving, onExit);

  useEffect(() => {
    if (!autoAdvance || leaving) return;
    const timer = window.setTimeout(leave, 3000);
    return () => window.clearTimeout(timer);
  }, [autoAdvance, leave, leaving]);

  return (
    <section
      className="design3-challenge"
      data-leaving={leaving || undefined}
      inert={leaving}
    >
      {sceneMotion && (
        <div className="challenge-background" aria-hidden="true" />
      )}
      <h1
        data-auto-advance={autoAdvance || undefined}
        aria-label={`${title}を描いてみよう！`}
      >
        {taskId === "giraffe" ? (
          <CardLettering
            text={title}
            className="design3-challenge-giraffe-title"
            src={assetPath(
              "illustrations/pdf-design/challenge-giraffe-title.svg",
            )}
          />
        ) : (
          <strong style={titleSize}>
            <Furi text={topLine} />
            {twoLines && <><br /><Furi text={part} /></>}
          </strong>
        )}
        <CardLettering
          text="を描いてみよう！"
          className="design3-challenge-prompt"
          src={assetPath("illustrations/pdf-design/challenge-prompt.svg")}
        />
      </h1>
      <DifficultyPill
        regionCount={regionCount}
        taskId={taskId}
        level={difficulty}
      />
      {tapAnywhere ? (
        <button
          className="design3-challenge-tap"
          type="button"
          aria-label={tapLabel}
          onClick={leave}
        />
      ) : (
        <button
          className="design3-pill design3-challenge-start"
          type="button"
          onClick={leave}
        >
          描きはじめる
          <ChevronRight size={20} aria-hidden="true" />
        </button>
      )}
    </section>
  );
}

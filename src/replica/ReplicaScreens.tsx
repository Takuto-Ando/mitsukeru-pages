import { pitsuneLines, tutorialHighlights } from "../content/pitsuneLines";
import { CardLettering } from "../components/CardLettering";
import { Camera, ChevronRight, Pencil } from "lucide-react";
import { assetPath } from "../content/artwork";
import { TutorialProgress } from "../components/IntroFlow";

const backgrounds = {
  wave: ["こんにちは！", "green"],
  book: ["やってみる！", "green"],
  camera: ["撮ってみる！", "orange"],
  easel: ["描いてみる！", "orange"],
} as const;

export function ReplicaIntro({
  pose,
  onNext,
  onSkip,
  progress,
  modelDownload = false,
}: {
  pose: keyof typeof backgrounds;
  onNext: () => void;
  onSkip?: () => void;
  progress?: number;
  modelDownload?: boolean;
}) {
  const [action, color] = backgrounds[pose];
  const lines = pitsuneLines.tutorial[modelDownload ? "cameraLoading" : pose];
  const folder = "illustrations/pdf-design/";
  const ActionIcon =
    pose === "camera" ? Camera : pose === "easel" ? Pencil : ChevronRight;
  return (
    <section
      className="design3-intro"
      aria-label={pose === "easel" ? "スケッチの案内" : "ピツネのあいさつ"}
      data-pose={pose}
      data-figma-art={pose}
      data-entry-lettering={pose}
      data-tutorial-step={progress}
    >
      <p className="design3-intro-message" key={pose}>
        <CardLettering
          text={lines.join(" ")}
          lines={lines}
          highlights={tutorialHighlights[pose]}
          src={assetPath(folder + "entry-" + pose + "-message.svg")}
        />
      </p>
      <img
        key={pose}
        alt=""
        className="design3-intro-original"
        src={assetPath(
          pose === "easel"
            ? folder + "pitsune-easel.svg"
            : "figma/entry/" + pose + ".svg",
        )}
      />
      {progress && <TutorialProgress step={progress} />}
      {onSkip && (
        <button className="design3-intro-skip" type="button" onClick={onSkip}>
          スキップ
        </button>
      )}
      <button
        className="design3-intro-next"
        data-color={color}
        aria-label={action}
        onClick={onNext}
      >
        <CardLettering
          text={action}
          src={assetPath(folder + "entry-" + pose + "-action.svg")}
        />
        {import.meta.env.VITE_LEGACY_EDITIONS !== "1" && (
          <ActionIcon aria-hidden="true" className="intro-action-icon" />
        )}
      </button>
    </section>
  );
}

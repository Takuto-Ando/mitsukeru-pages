import { useId, useMemo, useRef, useState } from "react";
import type { CSSProperties, ReactNode } from "react";
import { sketchPresentationFor } from "../content/sketchPresentation";
import { celebrationFor } from "../content/celebrations";
import { celebrationOrigin } from "./FeatureCelebration";
import {
  GiraffeLeafBite,
  giraffeJawBottom,
  giraffeTongueStroke,
} from "./GiraffeLeafBite";
import { getStrokeStyle } from "../drawing/styles";
import { AnimalSketchMotion } from "./AnimalSketchMotion";
import type { SceneViewport } from "../drawing/viewport";
import { motion, useReducedMotion } from "motion/react";
import { artwork, assetPath } from "../content/artwork";
import {
  scenes,
  clipStrokes,
  drawingRegions,
  type Scene,
} from "../content/scenes";
import { SceneBase, SceneRegions } from "./ObservationScene";
import { SketchLines } from "../Illustrations";
import type { ObservationGroup } from "../content/groups";
import type { Stroke } from "../types";
type Mode = "slider" | "drawing" | "answer" | "overlay";
function UserSketchLines({
  strokes,
  height,
  replayKey,
}: {
  strokes: Stroke[];
  height: number;
  replayKey: number;
}) {
  return (
    <>
      {strokes.map((stroke, index) => {
        const fill = getStrokeStyle(stroke)?.fill;
        return fill ? (
          <image
            key={index}
            href={fill}
            width={600}
            height={height}
            preserveAspectRatio="none"
          />
        ) : null;
      })}
      <SketchLines strokes={strokes} replayKey={replayKey} />
    </>
  );
}

export function SketchComparison({
  strokes,
  scene = scenes.goat,
  note,
  completed = false,
  images,
  onSliderCommit,
  initialMode = "slider",
  cardFooter,
  afterCard,
  compactCard = false,
  stageOverlay,
  viewport,
  animateDrawingFor,
  showReplay = true,
  showModes = true,
  unrestrictedDrawing = false,
}: {
  strokes: Stroke[];
  scene?: Scene;
  note?: string;
  completed?: boolean;
  images?: { own: string; answer: string };
  initialMode?: Mode;
  cardFooter?: ReactNode;
  afterCard?: ReactNode;
  compactCard?: boolean;
  stageOverlay?: ReactNode;
  viewport?: SceneViewport;
  animateDrawingFor?: string;
  showReplay?: boolean;
  showModes?: boolean;
  unrestrictedDrawing?: boolean;
  onSliderCommit?: (
    from: number,
    to: number,
    via: "pointer" | "keyboard",
  ) => void;
  profile?: { background: string; answer: string };
  answer: ObservationGroup["answer"];
}) {
  const [mode, setMode] = useState<Mode>(initialMode),
    [position, setPosition] = useState(50),
    [replayKey, setReplayKey] = useState(0);
  const clip = useId(),
    left = useId(),
    right = useId(),
    outsideTongue = useId(),
    reduce = useReducedMotion();
  const drag = useRef<{ id: number; from: number } | undefined>(undefined),
    value = useRef(position);
  const art = scene.artworkOverride || artwork[scene.id];
  const height = scene.frameHeight || 400;
  const presentation = sketchPresentationFor(scene);
  const animalMotion =
    completed &&
    mode === "drawing" &&
    animateDrawingFor &&
    unrestrictedDrawing &&
    !images
      ? presentation?.resultMotion
      : undefined;
  const artworkInFront =
    presentation?.inkLayer === "behind" && !images && mode === "drawing";
  // The giraffe tongue's own lines stay still in the drawing mode (no pivot motion).
  const giraffeDrawingStill =
    unrestrictedDrawing && scene.id === "giraffe" && mode === "drawing";
  const visible = useMemo(
    () => (unrestrictedDrawing ? strokes : clipStrokes(strokes, scene)),
    [scene, strokes, unrestrictedDrawing],
  );
  const tongue = useMemo(() => {
    if (scene.id !== "giraffe" || !completed || !animateDrawingFor) return;
    const bottom = giraffeJawBottom / height;
    const regions = drawingRegions(scene)
      .filter((region) => region.y < bottom)
      .map((region) => ({
        ...region,
        height: Math.min(region.height, bottom - region.y),
      }));
    const target = { ...scene, regions, maskHoles: undefined };
    const lines = visible.filter((stroke) => !getStrokeStyle(stroke)?.fill);
    const fills = visible.filter((stroke) => getStrokeStyle(stroke)?.fill);
    const shape = clipStrokes(lines, target);
    const stroke = giraffeTongueStroke(shape);
    if (stroke) return { target, shape, stroke, lines, fills };
  }, [animateDrawingFor, completed, height, scene, visible]);
  const userLines = (
    <UserSketchLines strokes={visible} height={height} replayKey={replayKey} />
  );
  const userClip = unrestrictedDrawing ? undefined : `url(#${clip})`;
  const authoredMotion = presentation?.motion;
  const drawingMotion = animateDrawingFor
    ? (authoredMotion?.kind ?? celebrationFor(animateDrawingFor).kind)
    : undefined;
  const drawingPivot = drawingMotion
    ? (authoredMotion?.origin ??
      celebrationOrigin(
        scene,
        drawingMotion === "tongue" ? "sway" : drawingMotion,
      ))
    : undefined;
  const giraffeBite =
    drawingMotion === "tongue" && artworkInFront ? tongue : undefined;
  const viewX = viewport?.x ?? 0;
  const viewY = viewport?.y ?? 0;
  const viewWidth = viewport?.width ?? 600;
  const viewHeight = viewport?.height ?? height;
  const visibleDrawingWidth = (viewWidth * position) / 100;
  const set = (n: number) => {
    const next = Math.max(0, Math.min(100, Math.round(n)));
    value.current = next;
    setPosition(next);
  };
  const point = (e: React.PointerEvent<HTMLDivElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    set(((e.clientX - r.left) / r.width) * 100);
  };
  const commit = (via: "pointer" | "keyboard", from: number) => {
    if (from !== value.current) onSliderCommit?.(from, value.current, via);
  };
  return (
    <div className="sketch-comparison completion-panel">
      <div
        className={
          compactCard
            ? "sketch-comparison-card sketch-result-card"
            : "sketch-comparison-card"
        }
      >
        <div className="comparison-stage">
          <motion.svg
            className="comparison-overlay"
            initial={false}
            animate={
              completed && !reduce
                ? { rotateY: [-5, 0], opacity: [0.8, 1] }
                : { rotateY: 0, opacity: 1 }
            }
            transition={{ duration: reduce ? 0 : 0.32, ease: "easeOut" }}
            viewBox={`${viewX} ${viewY} ${viewWidth} ${viewHeight}`}
            style={
              compactCard
                ? undefined
                : { aspectRatio: viewport?.aspectRatio ?? `600 / ${height}` }
            }
            preserveAspectRatio={
              compactCard && !viewport ? "xMidYMid meet" : "none"
            }
            role="img"
            aria-label={scene.label + "の描画とお手本"}
            data-mode={mode}
          >
            <defs>
              <clipPath id={clip}>
                <SceneRegions scene={scene} />
              </clipPath>
              <clipPath id={left}>
                <rect
                  x={viewX}
                  y={viewY}
                  width={visibleDrawingWidth}
                  height={viewHeight}
                />
              </clipPath>
              <clipPath id={right}>
                <rect
                  x={viewX + visibleDrawingWidth}
                  y={viewY}
                  width={viewWidth - visibleDrawingWidth}
                  height={viewHeight}
                />
              </clipPath>
            </defs>
            <g
              className={
                drawingMotion === "charge" ? "charge-scene" : undefined
              }
              style={
                drawingMotion === "charge"
                  ? ({
                      "--charge-origin-x": `${viewX + viewWidth / 2}px`,
                      "--charge-origin-y": `${viewY + viewHeight / 2}px`,
                    } as CSSProperties)
                  : undefined
              }
            >
              {!images && !artworkInFront && !animalMotion && (
                <SceneBase scene={scene} completed />
              )}
              <g
                clipPath={mode === "slider" ? `url(#${left})` : undefined}
                visibility={mode === "answer" ? "hidden" : "visible"}
                data-testid="comparison-left"
              >
                {images ? (
                  <image href={images.own} width="600" height={height} />
                ) : (
                  !artworkInFront &&
                  !animalMotion && <SceneBase scene={scene} completed />
                )}
              </g>
              <motion.g
                data-testid="answer-shape"
                data-answer-kind={
                  art.reference || images ? "complete-animal" : "legacy"
                }
                clipPath={mode === "slider" ? `url(#${right})` : undefined}
                visibility={mode === "drawing" ? "hidden" : "visible"}
                initial={reduce ? false : { opacity: 0 }}
                animate={{ opacity: mode === "drawing" ? 0 : 1 }}
                transition={{ duration: reduce ? 0 : 0.8 }}
              >
                {animalMotion ? null : images ? (
                  <image href={images.answer} width="600" height={height} />
                ) : art.reference ? (
                  <image
                    href={assetPath(art.reference)}
                    width="600"
                    height={height}
                    preserveAspectRatio="none"
                  />
                ) : (
                  <g clipPath={`url(#${clip})`}>
                    <image
                      href={assetPath(art.answer || art.explanation!)}
                      width="600"
                      height={height}
                    />
                  </g>
                )}
              </motion.g>
              {animalMotion ? (
                <AnimalSketchMotion
                  kind={animalMotion}
                  strokes={visible}
                  drawingHeight={height}
                >
                  <g data-testid="user-lines">{userLines}</g>
                </AnimalSketchMotion>
              ) : giraffeBite ? (
                <GiraffeLeafBite
                  stroke={giraffeBite.stroke}
                  foreground={<SceneBase scene={scene} completed foreground />}
                  otherInk={
                    unrestrictedDrawing && (
                      <>
                        <defs>
                          <mask
                            id={outsideTongue}
                            maskUnits="userSpaceOnUse"
                            x="0"
                            y="0"
                            width="600"
                            height={height}
                          >
                            <rect width="600" height={height} fill="white" />
                            <g fill="black">
                              <SceneRegions scene={giraffeBite.target} />
                            </g>
                          </mask>
                        </defs>
                        <UserSketchLines
                          strokes={giraffeBite.fills}
                          height={height}
                          replayKey={replayKey}
                        />
                        <g
                          mask={`url(#${outsideTongue})`}
                          data-testid="untargeted-lines"
                        >
                          <UserSketchLines
                            strokes={giraffeBite.lines}
                            height={height}
                            replayKey={replayKey}
                          />
                        </g>
                      </>
                    )
                  }
                >
                  <g clipPath={userClip} data-testid="user-lines">
                    <UserSketchLines
                      strokes={giraffeBite.shape}
                      height={height}
                      replayKey={replayKey}
                    />
                  </g>
                </GiraffeLeafBite>
              ) : (
                <g clipPath={mode === "slider" ? `url(#${left})` : undefined}>
                  <g clipPath={userClip}>
                    <motion.g
                      data-testid="user-lines"
                      visibility={mode === "answer" ? "hidden" : "visible"}
                      animate={{ opacity: mode === "answer" ? 0 : 1 }}
                      transition={{ duration: reduce ? 0 : 0.2 }}
                    >
                      {drawingMotion &&
                      drawingMotion !== "charge" &&
                      drawingPivot &&
                      !giraffeDrawingStill ? (
                        <g
                          transform={`translate(${drawingPivot.x} ${drawingPivot.y})`}
                        >
                          <g
                            className={`feature-lines feature-anim-${drawingMotion} comparison-drawing-motion`}
                          >
                            <g
                              transform={`translate(${-drawingPivot.x} ${-drawingPivot.y})`}
                            >
                              {userLines}
                            </g>
                          </g>
                        </g>
                      ) : (
                        userLines
                      )}
                    </motion.g>
                  </g>
                </g>
              )}
              {artworkInFront && !giraffeBite && !animalMotion && (
                <SceneBase scene={scene} completed foreground />
              )}
            </g>
          </motion.svg>
          {mode === "slider" && (
            <div
              className="comparison-slider"
              role="slider"
              tabIndex={0}
              aria-label="自分の絵とお手本の境目"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={position}
              aria-valuetext={`左が自分の絵、右がお手本。境目は${position}パーセント`}
              onPointerDown={(e) => {
                if (drag.current || !e.isPrimary || e.button !== 0) return;
                e.preventDefault();
                drag.current = { id: e.pointerId, from: value.current };
                try {
                  e.currentTarget.setPointerCapture(e.pointerId);
                } catch {
                  /* Pointer already ended. */
                }
                point(e);
              }}
              onPointerMove={(e) => {
                if (drag.current?.id === e.pointerId) point(e);
              }}
              onPointerUp={(e) => {
                if (drag.current?.id !== e.pointerId) return;
                point(e);
                commit("pointer", drag.current.from);
                drag.current = undefined;
              }}
              onPointerCancel={() => {
                if (drag.current) {
                  commit("pointer", drag.current.from);
                  drag.current = undefined;
                }
              }}
              onLostPointerCapture={() => {
                if (drag.current) {
                  commit("pointer", drag.current.from);
                  drag.current = undefined;
                }
              }}
              onKeyDown={(e) => {
                const from = value.current;
                let n = from;
                const step = e.shiftKey ? 10 : 1;
                if (e.key === "ArrowLeft" || e.key === "ArrowDown") n -= step;
                else if (e.key === "ArrowRight" || e.key === "ArrowUp")
                  n += step;
                else if (e.key === "Home") n = 0;
                else if (e.key === "End") n = 100;
                else return;
                e.preventDefault();
                set(n);
                commit("keyboard", from);
              }}
            >
              <span
                className="comparison-divider"
                style={{ left: `${position}%` }}
              >
                <span aria-hidden="true">↔</span>
              </span>
            </div>
          )}
          {stageOverlay}
        </div>
        {cardFooter}
      </div>
      {afterCard}
      {showModes ? (
        <>
          <div
            className="comparison-modes"
            role="group"
            aria-label="比較の表示"
          >
            {(
              [
                ["slider", "左右で比べる"],
                ["drawing", "自分の絵"],
                ["overlay", "重ね合わせ"],
                ["answer", "お手本"],
              ] as const
            ).map(([v, label]) => (
              <button
                key={v}
                aria-pressed={mode === v}
                onClick={() => setMode(v)}
              >
                {label}
              </button>
            ))}
            {showReplay && (
              <button
                className="replay-button"
                onClick={() => {
                  setMode("drawing");
                  setReplayKey((k) => k + 1);
                }}
              >
                リプレイ
              </button>
            )}
          </div>
          <p className="comparison-legend">
            {mode === "slider" ? (
              <>
                <span>左：自分の絵</span>
                <span>右：お手本</span>
              </>
            ) : (
              <>
                <span>自分の絵：描いた線</span>
                <span>完成した動物：お手本</span>
              </>
            )}
          </p>
          <p className="result-caption">
            {note || "自分の絵とお手本を、同じ場所で見くらべよう。"}
            <br />
            {mode === "slider"
              ? "境目を動かして、見つけた形を比べてみよう。"
              : "そっくりでなくても大丈夫。見えた形を確かめよう。"}
          </p>
        </>
      ) : (
        note && <p className="result-caption">{note}</p>
      )}
    </div>
  );
}

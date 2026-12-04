import { type CSSProperties, type ReactNode, useId } from "react";
import { assetPath } from "../content/artwork";
import {
  figmaDrawingCard,
  figmaSketchAssets,
  ibisBeakGuide,
  type AnimalResultMotion,
} from "../content/sketchPresentation";
import type { Point, Stroke } from "../types";
import { GroundTexture } from "./GroundTexture";
import { SavannaSketchMotion } from "./SavannaSketchMotion";
import "./animal-sketch-motion.css";

const hoofArtwork = { x: 36, y: 115, width: 330, height: 373.5 };
const hoofFrame = { x: 47, y: 188, width: 307.497, height: 348 };
const flamingoArtwork = { x: -112, y: 142, width: 452, height: 511.55 };
const flamingoFrame = { x: 47.16, y: 188.069, width: 307.118, height: 347.571 };
const guineafowlFrame = { x: 46, y: 190, width: 306, height: 346 };
const ibisFrame = { x: 47.1593, y: 188.069, width: 307.118, height: 347.571 };
const ibisArtwork = { x: 0, y: 0, width: 402, height: 874 };
const ibisGround = { x: 47, y: 440, width: 308, height: 96, color: "#765536" };
const ibisGroundOutline = "M47 440H355V536H47Z";
// Fit drawing endpoints (271.03,286.04) and (235.08,354.05) to the
// matching beak openings in the result frame.
const beakAngle = 61.52;
const beakScale = 0.9085;
const beakDrawRoot = { x: 253.06, y: 320.04 };
const beakResultRoot = { x: 247.59, y: 369.04 };
const neckPivot = { x: flamingoFrame.x, y: 421 };

function stageViewBox({ x, y, width, height }: typeof hoofArtwork) {
  return `${x} ${y} ${width} ${height}`;
}

function OriginalLayer({
  name,
  frame,
  className,
}: {
  name: string;
  frame: typeof hoofArtwork;
  className?: string;
}) {
  return (
    <image
      href={assetPath(`${figmaSketchAssets}${name}.svg`)}
      {...frame}
      className={className}
      preserveAspectRatio="none"
    />
  );
}

function transformed(
  point: Point,
  from: Point,
  to: Point,
  angle: number,
  scale = 1,
): Point {
  const radians = (angle * Math.PI) / 180;
  const dx = (point.x - from.x) * scale;
  const dy = (point.y - from.y) * scale;
  return {
    x: to.x + dx * Math.cos(radians) - dy * Math.sin(radians),
    y: to.y + dx * Math.sin(radians) + dy * Math.cos(radians),
  };
}

function DrawnInFigmaSpace({
  children,
  drawingHeight,
}: {
  children: ReactNode;
  drawingHeight: number;
}) {
  const { x, y, width, height } = figmaDrawingCard;
  return (
    <g
      transform={`translate(${x} ${y}) scale(${width / 600} ${height / drawingHeight})`}
    >
      {children}
    </g>
  );
}

function HoofRun({ ink }: { ink: ReactNode }) {
  return (
    <svg
      viewBox={stageViewBox(hoofFrame)}
      preserveAspectRatio="none"
      overflow="hidden"
      width="100%"
      height="100%"
    >
      <path d="M47 324H355V536H47Z" fill="#DEB861" />
      <g transform="translate(402 0) scale(-1 1)">
        <GroundTexture
          x={53}
          y={326}
          width={296}
          height={81}
          color="#ae873f"
          opacity={0.48}
        />
      </g>
      <GroundTexture
        x={47}
        y={411}
        width={308}
        height={125}
        color="#ae873f"
        opacity={0.72}
      />
      <path
        className="hoof-dust"
        d="M78 458l-10 9m91 5-5 9m99-29 7 9m57 22 11 12"
        fill="none"
        stroke="#F9E6BE"
        strokeWidth="4"
        strokeLinecap="round"
        opacity=".64"
      />
      {(
        [
          {
            name: "giraffe-hoof-left",
            x: 74,
            y: 149,
            pivot: 133,
            side: "left",
          },
          {
            name: "giraffe-hoof-right",
            x: 210,
            y: 188,
            pivot: 270,
            side: "right",
          },
        ] as const
      ).map(({ name, x, y, pivot, side }) => (
        <g key={name} transform={`translate(${pivot} ${hoofFrame.y})`}>
          <g className={`hoof-stride hoof-stride--${side}`}>
            <g transform={`translate(${-pivot} ${-hoofFrame.y})`}>
              <g
                data-testid="running-hoof-ink"
                transform={`translate(${x} ${y}) scale(.576 .631) translate(-90 -68)`}
              >
                {ink}
              </g>
              <OriginalLayer name={name} frame={hoofArtwork} />
            </g>
          </g>
        </g>
      ))}
    </svg>
  );
}

function FlamingoFeed({
  ink,
  strokes,
  drawingHeight,
}: {
  ink: ReactNode;
  strokes: Stroke[];
  drawingHeight: number;
}) {
  const { x, y, width, height } = figmaDrawingCard;
  const distance = ({ x, y }: Point) =>
    Math.hypot(x - beakDrawRoot.x, y - beakDrawRoot.y);
  const tip = strokes.flat().reduce<Point>(
    (best, point) => {
      const px = x + (point.x * width) / 600;
      const py = y + (point.y * height) / drawingHeight;
      if (
        px >= 230 &&
        px <= 355 &&
        py >= 280 &&
        py <= 491 &&
        distance({ x: px, y: py }) > distance(best)
      )
        return { x: px, y: py };
      return best;
    },
    { x: 253, y: 338 },
  );
  const beakTip = transformed(
    tip,
    beakDrawRoot,
    beakResultRoot,
    beakAngle,
    beakScale,
  );
  // Match the held pose in flamingo-dive. At the catch the moving shrimp
  // changes from the water coordinate space to the drawn beak's tip.
  const catchTip = transformed(beakTip, neckPivot, neckPivot, 8);
  const style = {
    "--shrimp-catch-x": `${catchTip.x}px`,
    "--shrimp-catch-y": `${catchTip.y}px`,
    "--shrimp-swallow-x": `${beakResultRoot.x - beakTip.x}px`,
    "--shrimp-swallow-y": `${beakResultRoot.y - beakTip.y}px`,
  } as CSSProperties;
  const shrimp = { x: -23.05, y: -17.1, width: 46.1, height: 34.2 };
  return (
    <svg
      viewBox={stageViewBox(flamingoFrame)}
      preserveAspectRatio="none"
      overflow="hidden"
      width="100%"
      height="100%"
      style={style}
    >
      <g className="flamingo-shrimp-swim">
        <OriginalLayer name="flamingo-shrimp" frame={shrimp} />
      </g>
      <g transform={`translate(${neckPivot.x} ${neckPivot.y})`}>
        <g className="flamingo-dive">
          <g transform={`translate(${-neckPivot.x} ${-neckPivot.y})`}>
            <g transform={`translate(${beakTip.x} ${beakTip.y})`}>
              <g className="flamingo-shrimp-caught">
                <OriginalLayer name="flamingo-shrimp" frame={shrimp} />
              </g>
            </g>
            <g
              transform={`translate(${beakResultRoot.x} ${beakResultRoot.y}) rotate(${beakAngle}) scale(${beakScale}) translate(${-beakDrawRoot.x} ${-beakDrawRoot.y})`}
            >
              {ink}
            </g>
            <OriginalLayer name="flamingo-dive" frame={flamingoArtwork} />
          </g>
        </g>
      </g>
      <path
        className="flamingo-water"
        d="M36 421Q75 418 115 421T195 421T275 421T365 421V541H36Z"
        fill="#6095B9"
        opacity=".49"
      />
    </svg>
  );
}

function GuineafowlHide({ ink }: { ink: ReactNode }) {
  return (
    <svg
      viewBox={stageViewBox(guineafowlFrame)}
      preserveAspectRatio="none"
      overflow="hidden"
      width="100%"
      height="100%"
    >
      <OriginalLayer name="guineafowl-floor" frame={guineafowlFrame} />
      <GroundTexture
        x={46}
        y={429}
        width={306}
        height={107}
        color="#a78e73"
        opacity={0.46}
      />
      <OriginalLayer
        name="guineafowl-light"
        frame={guineafowlFrame}
        className="guineafowl-dapple"
      />
      <g className="guineafowl-camouflage">
        <OriginalLayer name="guineafowl-feet" frame={guineafowlFrame} />
        <g transform="translate(0 473)">
          <g className="guineafowl-breath">
            <g transform="translate(0 -473)">
              <OriginalLayer name="guineafowl-result" frame={guineafowlFrame} />
              <g transform="translate(34.1 59) scale(.803)">{ink}</g>
            </g>
          </g>
        </g>
      </g>
    </svg>
  );
}

// Match the two seams of the Figma drawing and result beak guides.
const ibisBeakDrawRoot = { x: 194.4665, y: 329.033 };
const ibisBeakResultRoot = { x: 219.2385, y: 289.3245 };
const ibisBeakAngle = 52.1185;
const ibisBeakScale = 0.83872;
// Keep the lower end of the original body contour against the stationary mask.
const ibisPivot = { x: ibisFrame.x, y: 431.477 };
const ibisWorm = { x: -28, y: -28, width: 56, height: 56 };

function ibisBeakPlacement(strokes: Stroke[], drawingHeight: number) {
  const guide = ibisBeakGuide;
  const paper = figmaDrawingCard;
  let tip = { x: 154, y: 504 };
  let farthest = 0;
  let beakStroke: Point[] = [];
  let tipIndex = 0;
  const align = (point: Point) => transformed(
    point, ibisBeakDrawRoot, ibisBeakResultRoot, ibisBeakAngle, ibisBeakScale,
  );
  for (const stroke of strokes) {
    const points = stroke.map((point) => ({
      x: paper.x + (point.x * paper.width) / 600,
      y: paper.y + (point.y * paper.height) / drawingHeight,
    }));
    for (const [index, { x, y }] of points.entries()) {
      if (
        x < guide[0] ||
        x > guide[0] + guide[2] ||
        y < guide[1] ||
        y > guide[1] + guide[3]
      )
        continue;
      const aligned = align({ x, y });
      if (
        aligned.y < ibisBeakResultRoot.y - 12 ||
        aligned.y > 542 ||
        aligned.x < 77 ||
        aligned.x > 322
      )
        continue;
      const distance = aligned.y - ibisBeakResultRoot.y;
      if (distance > farthest) {
        farthest = distance;
        tip = aligned;
        beakStroke = points.map(align);
        tipIndex = index;
      }
    }
  }
  const distanceToMouth = (point: Point) => Math.hypot(
    point.x - ibisBeakResultRoot.x, point.y - ibisBeakResultRoot.y,
  );
  const rootIndex = beakStroke.reduce((nearest, point, index) =>
    distanceToMouth(point) < distanceToMouth(beakStroke[nearest]) ? index : nearest,
    0,
  );
  const path = beakStroke.slice(
    Math.min(rootIndex, tipIndex),
    Math.max(rootIndex, tipIndex) + 1,
  );
  if (tipIndex > rootIndex) path.reverse();
  if (path.length < 2) path.push(tip, ibisBeakResultRoot);
  // Sample by distance so the worm moves at the same pace through wobbly
  // strokes and through strokes drawn in the opposite direction.
  const lengths = [0];
  for (let i = 1; i < path.length; i++) {
    lengths.push(lengths[i - 1] + Math.hypot(
      path[i].x - path[i - 1].x, path[i].y - path[i - 1].y,
    ));
  }
  const total = lengths.at(-1)!;
  function along(fraction: number) {
    const distance = total * fraction;
    const index = lengths.findIndex((length) => length >= distance);
    if (index < 1) return path[0];
    const a = path[index - 1];
    const b = path[index];
    const progress = (distance - lengths[index - 1]) / (lengths[index] - lengths[index - 1]);
    return { x: a.x + (b.x - a.x) * progress, y: a.y + (b.y - a.y) * progress };
  }
  const tangent = along(0.18);
  const slant = (tip.x - tangent.x) / Math.max(5, tip.y - tangent.y);
  return { tip, slant: Math.max(-1.35, Math.min(1.35, slant)), along };
}

function IbisDig({
  ink,
  strokes,
  drawingHeight,
}: {
  ink: ReactNode;
  strokes: Stroke[];
  drawingHeight: number;
}) {
  const opening = useId();
  const { tip, slant, along } = ibisBeakPlacement(strokes, drawingHeight);
  const soilTop = 440;
  const contactDepth = Math.min(502, Math.max(461, tip.y + 6));
  // A shorter beak reaches the soil by leaning forward and moving down
  // inside the stationary mask. Limit the tilt so its left seam stays hidden.
  const digAngle = Math.max(-4, Math.min(8, (contactDepth - tip.y) * 0.105));
  const tiltedTip = transformed(tip, ibisPivot, ibisPivot, digAngle);
  const digY = contactDepth - tiltedTip.y;
  const contact = { x: tiltedTip.x, y: contactDepth };
  const limitHoleX = (x: number) => Math.max(
    ibisFrame.x + 29,
    Math.min(ibisFrame.x + ibisFrame.width - 29, x),
  );
  const holeBottom = Math.min(contact.y + 28, ibisFrame.y + ibisFrame.height - 2);
  const holeDepth = holeBottom - soilTop;
  const holeOpening = limitHoleX(contact.x - (contact.y - soilTop) * slant);
  const holeEnd = limitHoleX(contact.x + (holeBottom - contact.y) * slant);
  const angleOffset = (holeEnd - holeOpening) / Math.hypot(holeEnd - holeOpening, holeDepth) * 10;
  const soilHole = [
    `M${holeOpening - 27} ${soilTop}`,
    `L${holeEnd - 19} ${holeBottom - 12 + angleOffset}`,
    `Q${holeEnd - 25} ${holeBottom} ${holeEnd} ${holeBottom}`,
    `Q${holeEnd + 25} ${holeBottom} ${holeEnd + 19} ${holeBottom - 12 - angleOffset}`,
    `L${holeOpening + 27} ${soilTop}Z`,
  ].join(" ");
  const wormY = Math.min(holeBottom - 8, contact.y + 15);
  const firstSwallow = along(0.31), secondSwallow = along(0.66);
  const style = {
    "--ibis-dig-y": `${digY}px`,
    "--ibis-dig-angle": `${digAngle}deg`,
    "--ibis-cut-depth": `${holeDepth}px`,
    "--ibis-emerge-x": `${limitHoleX(contact.x + (wormY - contact.y) * slant)}px`,
    "--ibis-emerge-y": `${wormY}px`,
    "--ibis-catch-x": `${contact.x}px`,
    "--ibis-catch-y": `${contact.y + 5}px`,
    "--ibis-swallow-one-x": `${firstSwallow.x - tip.x}px`,
    "--ibis-swallow-one-y": `${firstSwallow.y - tip.y}px`,
    "--ibis-swallow-two-x": `${secondSwallow.x - tip.x}px`,
    "--ibis-swallow-two-y": `${secondSwallow.y - tip.y}px`,
    "--ibis-swallow-x": `${ibisBeakResultRoot.x - tip.x}px`,
    "--ibis-swallow-y": `${ibisBeakResultRoot.y - tip.y}px`,
  } as CSSProperties;
  return (
    <svg
      viewBox={stageViewBox(ibisFrame)}
      preserveAspectRatio="none"
      overflow="hidden"
      width="100%"
      height="100%"
      style={style}
    >
      <defs>
        {/* The moving soil edge reveals the hole over the fixed ground. */}
        <mask id={opening} maskUnits="userSpaceOnUse" {...ibisFrame}>
          <path d={ibisGroundOutline} fill="white" />
          <path
            className="ibis-closed-soil"
            d={ibisGroundOutline}
            fill="black"
          />
        </mask>
      </defs>
      <path d={ibisGroundOutline} fill="#AD8253" />
      <GroundTexture {...ibisGround} opacity={0.72} />
      <path
        d={soilHole}
        fill="#835C3B"
        mask={`url(#${opening})`}
        data-testid="ibis-soil-hole"
      />
      <g className="ibis-worm-emerging" data-testid="ibis-worm-emerging">
        <OriginalLayer name="ibis-worm" frame={ibisWorm} />
      </g>
      <g transform={`translate(${ibisPivot.x} ${ibisPivot.y})`}>
        <g className="ibis-dig-pose">
          <g transform={`translate(${-ibisPivot.x} ${-ibisPivot.y})`}>
            <g transform={`translate(${tip.x} ${tip.y + 5})`}>
              <g className="ibis-worm-caught" data-testid="ibis-worm-caught">
                <OriginalLayer name="ibis-worm" frame={ibisWorm} />
              </g>
            </g>
            <g
              transform={`translate(${ibisBeakResultRoot.x} ${ibisBeakResultRoot.y}) rotate(${ibisBeakAngle}) scale(${ibisBeakScale}) translate(${-ibisBeakDrawRoot.x} ${-ibisBeakDrawRoot.y})`}
            >
              {ink}
            </g>
            <OriginalLayer name="ibis-result-bird" frame={ibisArtwork} />
          </g>
        </g>
      </g>
    </svg>
  );
}

export function AnimalSketchMotion({
  taskId,
  kind,
  strokes,
  drawingHeight,
  children,
}: {
  taskId: string;
  kind: AnimalResultMotion;
  strokes: Stroke[];
  drawingHeight: number;
  children: ReactNode;
}) {
  const ink = (
    <DrawnInFigmaSpace drawingHeight={drawingHeight}>
      {children}
    </DrawnInFigmaSpace>
  );
  return (
    <g data-testid="figma-animal-motion" data-motion={kind}>
      {kind === "savanna" ? (
        <SavannaSketchMotion taskId={taskId} ink={ink} strokes={strokes} drawingHeight={drawingHeight} />
      ) : kind === "hoof-run" ? (
        <HoofRun ink={ink} />
      ) : kind === "flamingo-feed" ? (
        <FlamingoFeed
          ink={ink}
          strokes={strokes}
          drawingHeight={drawingHeight}
        />
      ) : kind === "ibis-dig" ? (
        <IbisDig ink={ink} strokes={strokes} drawingHeight={drawingHeight} />
      ) : (
        <GuineafowlHide ink={ink} />
      )}
    </g>
  );
}

import { useId, type CSSProperties } from "react";
import type { Point } from "../types";
import { assetPath } from "../content/artwork";
import { savannaSketches } from "../content/savannaSketches";
import { figmaDrawingCard, savannaSketchAssets } from "../content/sketchPresentation";
import { Layer, Pivot, PositionedInk, inFigma, type MotionProps } from "./savannaMotionParts";
import { GroundTexture } from "./GroundTexture";
import { HippoRoar, HippoScatter } from "./HippoSketchMotion";
import { PorcupineQuillMotion } from "./PorcupineQuillMotion";
import "./savanna-sketch-motion.css";

const soilPieces = [
  "M-6 0Q-8-3-3-5L3-6 7-2 4 3-2 4Z",
  "M-5 1-6-2-2-5 4-4 6 0 3 4-3 4Z",
  "M-4 1Q-5-4 0-4Q5-5 6-1L4 3Q0 5-4 1Z",
];
const resultFrame = { x: 47, y: 190.88, width: 304.634, height: 344.76 };

function MeerkatDig({ asset, ink, strokes, drawingHeight }: MotionProps) {
  const wristY = 530;
  const claws = strokes
    .flatMap((stroke) => stroke.map((point) => inFigma(point, drawingHeight)))
    .filter(({ x, y }) => x >= 89 && x <= 316 && y >= 371 && y <= 583);
  const hands = [
    {
      side: "left",
      wrist: 96,
      inward: 1,
      delay: "0s",
      matrix: [-0.5231, -0.1631, 0.1631, -0.5231, 156.58, 613.16],
    },
    {
      side: "right",
      wrist: 303,
      inward: -1,
      delay: "0.95s",
      matrix: [0.5231, -0.1631, -0.1631, -0.5231, 237.64, 616.16],
    },
  ].map((paw) => {
    const [a, b, c, d, e, f] = paw.matrix;
    const reachX = 17 * paw.inward;
    const reachY = 18;
    const turn = 9 * paw.inward;
    const scaleX = 0.87;
    const scaleY = 0.89;
    const angle = (turn * Math.PI) / 180;
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);
    const contactPoint = ({ x, y }: Point) => {
      const dx = (a * x + c * y + e - paw.wrist) * scaleX;
      const dy = (b * x + d * y + f - wristY) * scaleY;
      return {
        x: paw.wrist + reachX + dx * cos - dy * sin,
        y: wristY + reachY + dx * sin + dy * cos,
      };
    };
    // The Figma ink matrices turn the drawn claws toward the top of the result.
    const tip =
      claws
        .map(contactPoint)
        .reduce<Point | undefined>(
          (best, point) => (!best || point.y < best.y ? point : best),
          undefined,
        ) ?? contactPoint({ x: 201, y: 458 });
    return {
      ...paw,
      tip,
      contact: `translate(${reachX}px, ${reachY}px) rotate(${turn}deg) scale(${scaleX}, ${scaleY})`,
    };
  });
  const [left, right] = hands;
  const center = {
    x: (left.tip.x + right.tip.x) / 2,
    y: (left.tip.y + right.tip.y) / 2 + 9,
  };
  const contactSpan = Math.abs(left.tip.x - right.tip.x);
  const holeWidth = Math.min(1.48, Math.max(1, contactSpan / 104));
  const openingWidth = Math.max(0.8, Math.min(1, contactSpan / (144 * holeWidth)));
  const holeFill = useId();
  const dustBlur = useId();
  return (
    <>
      <defs>
        <linearGradient id={holeFill} x2="0" y2="1">
          <stop stopColor="#5f391e" />
          <stop offset=".63" stopColor="#a06b3c" />
          <stop offset="1" stopColor="#bc8450" />
        </linearGradient>
        <filter
          id={dustBlur}
          filterUnits="userSpaceOnUse"
          x="-53"
          y="-28"
          width="107"
          height="54"
        >
          <feGaussianBlur stdDeviation="2.2" />
        </filter>
      </defs>
      <Layer asset={asset} name="soil" bleed />
      <g transform={`translate(${center.x} ${center.y}) scale(${holeWidth} 1)`}>
        <g
          className="savanna-hole"
          data-testid="meerkat-dig-hole"
          style={{ "--hole-opening-width": openingWidth } as CSSProperties}
        >
          <path
            d="M-86 4Q-86-23-61-29Q-42-39-26-35Q-9-46 8-40Q32-43 44-34Q71-34 83-17Q97 4 84 20Q48 44 1 38Q-62 40-86 4Z"
            fill="#c18c54"
          />
          <path
            d="M-77 0Q-77-30-13-34Q35-41 66-23Q88-11 74 12Q52 32 5 31Q-52 34-77 0Z"
            fill={`url(#${holeFill})`}
          />
          <path
            d="M-83 10Q-65 23-51 16Q-32 30-16 23Q3 36 20 25Q41 33 55 20Q70 20 84 8Q80 27 58 30Q27 47-13 42Q-59 40-83 10Z"
            fill="#d1a46b"
          />
          <path
            d="M-70 23q18 13 35 10m83 1q17-6 23-14M-4 39q15 3 28-3"
            fill="none"
            stroke="#e6bb81"
            strokeWidth="2.5"
            strokeLinecap="round"
            opacity=".72"
          />
          <path
            className="savanna-soil-pile"
            d="M-95 28q7-9 20-7q8-7 18 2q17-8 32 7q-34 19-70-2ZM31 31q7-11 22-10q13-12 26-6q15 0 23 12q-24 16-71 4Z"
            fill="#bd8752"
          />
        </g>
      </g>
      {hands.map(({ side, wrist, inward, delay, matrix, tip, contact }) => (
        <g
          key={side}
          style={
            {
              "--dig-contact": contact,
              "--dig-direction": inward,
              "--dig-delay": delay,
            } as CSSProperties
          }
        >
          <Pivot x={wrist} y={wristY} className="savanna-dig-hand">
            <Layer asset={asset} name={side} />
            <g transform={`matrix(${matrix.join(" ")})`}>{ink}</g>
          </Pivot>
          <g transform={`translate(${tip.x} ${tip.y})`} aria-hidden="true">
            <path
              className="savanna-dig-grooves"
              d="M-7-2q-4 6-9 9m16-5q-4 6-9 10m16-8q-3 5-8 9"
              transform={`scale(${inward} 1)`}
              fill="none"
              stroke="#744727"
              strokeWidth="2"
              strokeLinecap="round"
            />
            <g className="savanna-dig-dust" filter={`url(#${dustBlur})`}>
              <ellipse cx="-20" cy="0" rx="19" ry="10" fill="#e9c08b" />
              <ellipse cx="3" cy="-4" rx="24" ry="13" fill="#ebc494" />
              <ellipse cx="23" cy="2" rx="17" ry="9" fill="#dfb27c" />
            </g>
            {Array.from({ length: 9 }, (_, index) => {
              const direction = index % 4 === 0 ? inward : -inward;
              const fly = direction * (20 + index * 9);
              const rise = 20 + (index % 5) * 8;
              const size = 0.65 + ((index * 7) % 9) * 0.19;
              return (
                <g
                  key={index}
                  className="savanna-dig-particle"
                  style={
                    {
                      "--particle-delay": `${(index % 6) * 28}ms`,
                      "--scatter-x": `${fly}px`,
                      "--scatter-up": `${-rise}px`,
                      "--scatter-down": `${49 + (index % 5) * 11}px`,
                      "--scatter-spin": `${direction * (100 + (index % 4) * 65)}deg`,
                    } as CSSProperties
                  }
                >
                  <path
                    d={soilPieces[index % soilPieces.length]}
                    fill={
                      ["#a56b3b", "#c28d53", "#d9ad70", "#916441"][index % 4]
                    }
                    transform={`scale(${size})`}
                  />
                </g>
              );
            })}
          </g>
        </g>
      ))}
    </>
  );
}

function MeerkatGlasses({ asset, ink }: MotionProps) {
  const lenses = useId();
  return (
    <>
      <defs>
        <mask id={lenses} maskUnits="userSpaceOnUse" x="47" y="190" width="306" height="347">
          <Layer asset={asset} name="lenses" />
        </mask>
      </defs>
      <Layer asset={asset} name="sky" bleed />
      <Layer asset={asset} name="sun" className="savanna-sun" />
      <Pivot x={200} y={538} className="savanna-breathe">
        <Layer asset={asset} name="face" />
        <PositionedInk from={{ x: 22, y: 237 }} to={{ x: 78.023, y: 298.315 }} scale={0.67587}>
          {ink}
        </PositionedInk>
        <Layer asset={asset} name="eyes" />
        <Layer asset={asset} name="glasses" className="savanna-glasses" />
        <g mask={`url(#${lenses})`}>
          {[104, 201].map((x) => (
            <rect key={x} className="savanna-glint" x={x} y="333"
              width="23" height="121" fill="#fffcdb" />
          ))}
        </g>
      </Pivot>
    </>
  );
}

function MeerkatWatch({ asset, ink, strokes, drawingHeight }: MotionProps) {
  const watch = useId();
  const expectedRoot = { x: 172, y: 329 };
  const attachment = { x: 229, y: 401 };
  const scale = 0.43989;
  const tail = strokes
    .flatMap((stroke) => stroke.map((point) => inFigma(point, drawingHeight)))
    .filter(({ x, y }) => x >= 113 && x <= 369 && y >= 322);
  const rootDistance = ({ x, y }: Point) => Math.hypot(x - expectedRoot.x, y - expectedRoot.y);
  const root = tail.reduce<Point | undefined>((best, point) =>
    !best || rootDistance(point) < rootDistance(best) ? point : best, undefined,
  ) ?? expectedRoot;
  const length = tail.reduce((lowest, point) => Math.max(lowest, point.y - root.y), 0) * scale;
  const stretch = length > 0 ? Math.min(2.15, Math.max(1, 64 / length)) : 1;
  // A horizontal shear leaves its hinge still, so no gap opens in the ink.
  const tailHinge = attachment.y + Math.min(16, length * stretch / 4);
  const neck = { x: 195, y: 317 };
  const frameScale = resultFrame.width / figmaDrawingCard.width;
  const closeupOffset = {
    x: resultFrame.x + (root.x - figmaDrawingCard.x) * frameScale - attachment.x,
    y: resultFrame.y + (root.y - figmaDrawingCard.y) * frameScale - attachment.y,
  };
  return (
    <>
      <defs>
        <clipPath id={`${watch}-tail-root`}>
          <rect width="402" height={tailHinge + 0.5} />
        </clipPath>
        <clipPath id={`${watch}-tail-tip`}>
          <rect y={tailHinge} width="402" height={874 - tailHinge} />
        </clipPath>
        <clipPath id={`${watch}-body-lower`}>
          <rect y={neck.y - 0.5} width="402" height={874 - neck.y + 0.5} />
        </clipPath>
        <clipPath id={`${watch}-body-upper`}>
          <rect width="402" height={neck.y} />
        </clipPath>
      </defs>
      <g style={{
        "--closeup-x": `${closeupOffset.x}px`,
        "--closeup-y": `${closeupOffset.y}px`,
        "--closeup-zoom": frameScale / scale,
      } as CSSProperties}>
        <Pivot {...attachment} className="savanna-watch-camera">
          <Layer asset={asset} name="sky" bleed />
          <GroundTexture x={47} y={465} width={305} height={72} color="#845929" />
          <g className="savanna-watch-subject">
            <g className="savanna-tail-grounded" clipPath={`url(#${watch}-tail-root)`}>
              <g id={`${watch}-ink`}
                transform={`translate(${attachment.x} ${attachment.y}) scale(${scale} ${scale * stretch}) translate(${-root.x} ${-root.y})`}>
                {ink}
              </g>
            </g>
            <Pivot x={attachment.x} y={tailHinge} className="savanna-tail-tip">
              <use href={`#${watch}-ink`} clipPath={`url(#${watch}-tail-tip)`} />
            </Pivot>
            <g className="savanna-watch-body" clipPath={`url(#${watch}-body-lower)`}>
              <g id={`${watch}-body`}>
                <Layer asset={asset} name="body" />
              </g>
            </g>
            <Pivot {...neck} className="savanna-watch">
              <use href={`#${watch}-body`} clipPath={`url(#${watch}-body-upper)`} />
            </Pivot>
          </g>
        </Pivot>
      </g>
      <svg {...resultFrame} className="savanna-watch-closeup"
        viewBox={`${figmaDrawingCard.x} ${figmaDrawingCard.y} ${figmaDrawingCard.width} ${figmaDrawingCard.height}`}
        preserveAspectRatio="none" overflow="hidden" aria-hidden="true">
        {ink}
        <image {...figmaDrawingCard} preserveAspectRatio="none"
          href={assetPath(`${savannaSketchAssets}${asset}-draw.svg`)} />
      </svg>
    </>
  );
}

function FennecListen({ asset, ink }: MotionProps) {
  const ripples = useId();
  const steam = useId();
  return (
    <>
      <defs>
        <filter id={ripples} x="-35%" y="-25%" width="170%" height="150%">
          <feTurbulence baseFrequency=".027 .07" numOctaves="1" seed="2" result="air" />
          <feDisplacementMap in="SourceGraphic" in2="air" scale="6" xChannelSelector="R" yChannelSelector="G" />
        </filter>
        <linearGradient id={steam} gradientUnits="userSpaceOnUse" x1="0" y1="4" x2="-36" y2="-31">
          <stop stopColor="#b6bbc2" stopOpacity=".72" />
          <stop offset=".55" stopColor="#f4f5f4" />
          <stop offset="1" stopColor="white" stopOpacity=".85" />
        </linearGradient>
      </defs>
      <Layer asset={asset} name="sky" bleed />
      <Layer asset={asset} name="sun" className="savanna-sun savanna-sun--after-listen" />
      <Layer asset={asset} name="ground" bleed />
      <Layer asset={asset} name="sand" className="savanna-sand-relief" />
      <g className="savanna-listen-notes" fill="#956736" stroke="#956736"
        strokeWidth="2.4" strokeLinecap="round" aria-hidden="true">
        <ellipse cx="78" cy="252" rx="4.9" ry="3.1" transform="rotate(-20 78 252)" />
        <path d="M82 251V234q7 1 9 7" fill="none" />
        <ellipse cx="301" cy="254" rx="4.4" ry="3" transform="rotate(-20 301 254)" />
        <ellipse cx="313" cy="251" rx="4.4" ry="3" transform="rotate(-20 313 251)" />
        <path d="M305 253v-16l12-3v16m-12-9 12-3" fill="none" />
      </g>
      <g className="savanna-listen-particles" fill="#fffce9" stroke="#e2b775" strokeWidth="1" aria-hidden="true">
        <circle cx="67" cy="264" r="2.8" />
        <circle cx="88" cy="280" r="2.2" />
        <circle cx="101" cy="238" r="2.5" />
        <circle cx="285" cy="238" r="2.6" />
        <circle cx="314" cy="278" r="2.2" />
        <circle cx="330" cy="260" r="3" />
      </g>
      <Pivot x={201} y={516} className="savanna-listen-turn">
        <Pivot x={201} y={516} className="savanna-breathe">
          <PositionedInk from={{ x: 23, y: 228 }} to={{ x: 90, y: 209 }} scale={0.61647}>
            {ink}
          </PositionedInk>
          <Layer asset={asset} name="body" />
          {[118, 283].map((earX, index) => (
            <g
              key={earX}
              transform={`translate(${earX} 239) scale(${index === 0 ? 1 : -1} 1)`}
              fill="none"
              strokeLinecap="round"
              aria-hidden="true"
            >
              <g className="savanna-listen-waves" filter={`url(#${ripples})`}>
                <path
                  d="M-7-12Q-21 1-10 16m-7-34Q-36 0-20 25"
                  stroke="#b18153"
                  strokeWidth="3.5"
                />
                <path
                  d="M-9-12Q-23 1-12 16m-7-34Q-38 0-22 25"
                  stroke="#fff8e8"
                  strokeWidth="1.7"
                />
              </g>
              <g className="savanna-heat" stroke={`url(#${steam})`}>
                <path d="M0 0C-9-1-11-9-16-14S-29-17-34-27" strokeWidth="5.5" />
                <path d="M3-13C-6-14-8-21-12-25S-22-31-23-35" strokeWidth="3.75" />
              </g>
            </g>
          ))}
        </Pivot>
      </Pivot>
    </>
  );
}

function FennecWalk({ asset, ink }: MotionProps) {
  return (
    <>
      <Layer asset={asset} name="sky" bleed />
      <Layer asset={asset} name="sand" className="savanna-ground-flow" />
      <Pivot x={201} y={492} className="savanna-walking-body">
        <Pivot x={156} y={429} className="savanna-walk-left">
          <Layer asset={asset} name="feet-left" />
        </Pivot>
        <Pivot x={245} y={429} className="savanna-walk-right">
          <Layer asset={asset} name="feet-right" />
        </Pivot>
        <Layer asset={asset} name="body" />
        <Pivot x={196} y={411} className="savanna-fennec-tail">
          <PositionedInk from={{ x: -24.089, y: -80.555 }} to={{ x: 103, y: 229 }} scale={0.44239}>
            {ink}
          </PositionedInk>
        </Pivot>
      </Pivot>
    </>
  );
}

const motions = {
  "meerkat-claws": MeerkatDig,
  "meerkat-eyes": MeerkatGlasses,
  "meerkat-tail": MeerkatWatch,
  "fennec-ears": FennecListen,
  "fennec-tail": FennecWalk,
  "hippo-tail": HippoScatter,
  "hippo-mouth": HippoRoar,
  "porcupine-quills": PorcupineQuillMotion,
};

export function SavannaSketchMotion({ taskId, ...props }: Omit<MotionProps, "asset"> & {
  taskId: string;
}) {
  const asset = savannaSketches[taskId]?.asset as keyof typeof motions | undefined;
  const Motion = asset && motions[asset];
  if (!asset || !Motion) return null;
  return (
    <svg
      viewBox={`${resultFrame.x} ${resultFrame.y} ${resultFrame.width} ${resultFrame.height}`}
      preserveAspectRatio="none"
      overflow="hidden"
      width="100%"
      height="100%"
      data-savanna-motion={asset}
    >
      <Motion asset={asset} {...props} />
    </svg>
  );
}

import { useId, type CSSProperties } from "react";
import type { Point } from "../types";
import { assetPath } from "../content/artwork";
import { savannaSketches } from "../content/savannaSketches";
import { figmaDrawingCard, savannaSketchAssets } from "../content/sketchPresentation";
import { Layer, Pivot, PositionedInk, inFigma, type MotionProps } from "./savannaMotionParts";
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
  const claws = strokes.flatMap((stroke) =>
    stroke.map((point) => inFigma(point, drawingHeight)),
  );
  const tip = claws.reduce<Point | undefined>((best, point) => {
    const onClaw = point.y >= 366 && point.x > 70 && point.x < 331;
    return onClaw && (!best || point.y > best.y) ? point : best;
  }, undefined) ?? { x: 201, y: 458 };
  const hands = [
    { side: "left", wrist: 96, angle: 8, matrix: [-0.5231, -0.1631, 0.1631, -0.5231, 156.58, 613.16] },
    { side: "right", wrist: 303, angle: -8, matrix: [0.5231, -0.1631, -0.1631, -0.5231, 237.64, 616.16] },
  ].map((paw) => {
    const [a, b, c, d, e, f] = paw.matrix;
    const x = a * tip.x + c * tip.y + e;
    const y = b * tip.x + d * tip.y + f;
    const angle = paw.angle * Math.PI / 180;
    const dx = x - paw.wrist;
    const dy = y - 530;
    return {
      ...paw,
      tipX: paw.wrist + dx * Math.cos(angle) - dy * Math.sin(angle),
      tipY: 530 + dx * Math.sin(angle) + dy * Math.cos(angle),
    };
  });
  const center = { x: 200, y: Math.min(365, Math.max(282, (hands[0].tipY + hands[1].tipY) / 2)) };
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
        <filter id={dustBlur} filterUnits="userSpaceOnUse" x="-53" y="-28" width="107" height="54">
          <feGaussianBlur stdDeviation="2.2" />
        </filter>
      </defs>
      <Layer asset={asset} name="soil" bleed />
      <g transform={`translate(${center.x} ${center.y})`}>
        <g className="savanna-hole" data-testid="meerkat-dig-hole">
          <path d="M-86 4Q-86-23-61-29Q-42-39-26-35Q-9-46 8-40Q32-43 44-34Q71-34 83-17Q97 4 84 20Q48 44 1 38Q-62 40-86 4Z" fill="#c18c54" />
          <path d="M-77 0Q-77-30-13-34Q35-41 66-23Q88-11 74 12Q52 32 5 31Q-52 34-77 0Z" fill={`url(#${holeFill})`} />
          <path d="M-83 10Q-65 23-51 16Q-32 30-16 23Q3 36 20 25Q41 33 55 20Q70 20 84 8Q80 27 58 30Q27 47-13 42Q-59 40-83 10Z" fill="#d1a46b" />
          <path d="M-70 23q18 13 35 10m83 1q17-6 23-14M-4 39q15 3 28-3" fill="none" stroke="#e6bb81" strokeWidth="2.5" strokeLinecap="round" opacity=".72" />
          <path className="savanna-soil-pile" d="M-95 28q7-9 20-7q8-7 18 2q17-8 32 7q-34 19-70-2ZM31 31q7-11 22-10q13-12 26-6q15 0 23 12q-24 16-71 4Z" fill="#bd8752" />
        </g>
      </g>
      {hands.map(({ side, wrist, angle, matrix, tipX, tipY }) => {
        const targetX = center.x + (side === "left" ? -29 : 29);
        const reachX = Math.max(-75, Math.min(75, targetX - tipX));
        const reach = (530 - center.y - 7) / Math.max(45, 530 - tipY);
        return (
          <g key={side} style={{
            "--dig-x": `${reachX}px`,
            "--dig-length": Math.max(.82, Math.min(1.22, reach)),
            "--dig-turn": `${angle}deg`,
            "--hand-delay": side === "left" ? "0s" : ".23s",
          } as CSSProperties}>
            <Pivot x={wrist} y={530} className="savanna-dig-hand">
              <Layer asset={asset} name={side} />
              <g transform={`matrix(${matrix.join(" ")})`}>{ink}</g>
            </Pivot>
          </g>
        );
      })}
      <g transform={`translate(${center.x} ${center.y + 5})`}>
        <g className="savanna-dig-dust" aria-hidden="true">
          <g filter={`url(#${dustBlur})`}>
            <ellipse cx="-20" cy="0" rx="19" ry="10" fill="#e9c08b" />
            <ellipse cx="3" cy="-4" rx="24" ry="13" fill="#ebc494" />
            <ellipse cx="23" cy="2" rx="17" ry="9" fill="#dfb27c" />
          </g>
        </g>
        {Array.from({ length: 18 }, (_, index) => {
          const direction = index % 2 ? 1 : -1;
          const fly = direction * (40 + index % 9 * 12);
          const rise = 26 + index % 7 * 10;
          const size = 0.4 + ((index * 7) % 9) * 0.16;
          return (
            <g key={index} className="savanna-dig-particle" style={{
              "--particle-delay": `${(index % 6) * 28}ms`,
              "--scatter-x": `${fly}px`,
              "--scatter-up": `${-rise}px`,
              "--scatter-down": `${31 + index % 5 * 9}px`,
              "--scatter-spin": `${direction * (100 + (index % 4) * 65)}deg`,
            } as CSSProperties}>
              <path
                d={soilPieces[index % soilPieces.length]}
                fill={["#a56b3b", "#c28d53", "#d9ad70", "#916441"][index % 4]}
                transform={`scale(${size})`}
              />
            </g>
          );
        })}
      </g>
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
  const frameScale = resultFrame.width / figmaDrawingCard.width;
  const closeupOffset = {
    x: resultFrame.x + (root.x - figmaDrawingCard.x) * frameScale - attachment.x,
    y: resultFrame.y + (root.y - figmaDrawingCard.y) * frameScale - attachment.y,
  };
  return (
    <>
      <g style={{
        "--closeup-x": `${closeupOffset.x}px`,
        "--closeup-y": `${closeupOffset.y}px`,
        "--closeup-zoom": frameScale / scale,
      } as CSSProperties}>
        <Pivot {...attachment} className="savanna-watch-camera">
          <Layer asset={asset} name="sky" bleed />
          <g className="savanna-watch-subject">
            <Pivot x={161} y={501} className="savanna-watch">
              <Pivot x={161} y={501} className="savanna-breathe">
                <Pivot {...attachment} className="savanna-tail-grounded">
                  <g transform={`translate(${attachment.x} ${attachment.y}) scale(${scale} ${scale * stretch}) translate(${-root.x} ${-root.y})`}>
                    {ink}
                  </g>
                </Pivot>
                <Layer asset={asset} name="body" />
              </Pivot>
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
        <filter id={ripples} filterUnits="userSpaceOnUse" x="53" y="243" width="295" height="105">
          <feTurbulence baseFrequency=".027 .07" numOctaves="1" seed="2" result="air" />
          <feDisplacementMap in="SourceGraphic" in2="air" scale="6" xChannelSelector="R" yChannelSelector="G" />
        </filter>
        <linearGradient id={steam} gradientUnits="userSpaceOnUse" x1="0" y1="313" x2="0" y2="219">
          <stop stopColor="#b6bbc2" stopOpacity=".72" />
          <stop offset=".55" stopColor="#f4f5f4" />
          <stop offset="1" stopColor="white" stopOpacity=".85" />
        </linearGradient>
      </defs>
      <Layer asset={asset} name="sky" bleed />
      <Layer asset={asset} name="sun" className="savanna-sun savanna-sun--after-listen" />
      <Layer asset={asset} name="ground" bleed />
      <Layer asset={asset} name="sand" className="savanna-sand-relief" />
      <g className="savanna-listen-waves" filter={`url(#${ripples})`} aria-hidden="true"
        fill="none" strokeLinecap="round">
        <path d="M108 265C88 280 86 305 105 325m-10-73C69 271 65 312 90 337M285 266c20 16 22 42 3 59m9-73c25 18 30 60 5 85"
          stroke="#b18153" strokeWidth="3.5" />
        <path d="M103 264C85 278 80 308 102 329m-12-77C65 273 62 314 87 339M289 264c20 18 25 43 2 65m11-77c25 21 31 62 5 87"
          stroke="#fff8e8" strokeWidth="1.7" />
      </g>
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
        </Pivot>
      </Pivot>
      <g className="savanna-heat" fill="none" stroke={`url(#${steam})`}
        strokeLinecap="round" aria-hidden="true">
        <path d="M93 280c-11-9-11-19 1-31 9-9 8-17 2-25m19 39c-7-7-6-15 2-22 6-6 6-12 0-18"
          strokeWidth="6" />
        <path d="M294 277c10-10 10-17-1-27-8-8-8-18-2-27m22 37c8-7 8-15 0-23-5-5-5-12 1-18"
          strokeWidth="5" />
      </g>
    </>
  );
}

function FennecDig({ asset, ink }: MotionProps) {
  const holeFill = useId();
  return (
    <>
      <defs>
        <linearGradient id={holeFill} x2="0" y2="1">
          <stop stopColor="#94652f" />
          <stop offset="1" stopColor="#c19553" />
        </linearGradient>
      </defs>
      <Layer asset={asset} name="sky" bleed />
      <Layer asset={asset} name="sand" />
      {/* At full reach, the paw tips meet the hole at about (177, 476) and (227, 476). */}
      <g className="savanna-fennec-hole" aria-hidden="true">
        <path
          d="M140 481C141 469 169 462 201 463C233 462 258 470 263 480C270 493 240 506 200 505C164 505 136 495 140 481Z"
          fill="#c29552"
        />
        <path
          d="M148 481C152 471 177 466 201 467C230 466 251 473 255 481C260 491 235 501 200 500C172 501 144 491 148 481Z"
          fill={`url(#${holeFill})`}
        />
        <path
          d="M141 487C157 495 174 493 188 497C204 500 218 498 232 495C247 494 256 490 262 485C263 497 234 507 200 506C169 507 144 499 141 487Z"
          fill="#dbb573"
        />
      </g>
      <Pivot x={156} y={429} className="savanna-fennec-paw savanna-fennec-paw--left">
        <Layer asset={asset} name="feet-left" />
      </Pivot>
      <Pivot x={245} y={429} className="savanna-fennec-paw savanna-fennec-paw--right">
        <Layer asset={asset} name="feet-right" />
      </Pivot>
      <Layer asset={asset} name="body" />
      <Pivot x={196} y={411} className="savanna-fennec-tail">
        <PositionedInk
          from={{ x: -24.089, y: -80.555 }}
          to={{ x: 103, y: 229 }}
          scale={0.44239}
        >
          {ink}
        </PositionedInk>
      </Pivot>
    </>
  );
}

const motions = {
  "meerkat-claws": MeerkatDig,
  "meerkat-eyes": MeerkatGlasses,
  "meerkat-tail": MeerkatWatch,
  "fennec-ears": FennecListen,
  "fennec-tail": FennecDig,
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

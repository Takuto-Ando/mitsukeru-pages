import { useId, type CSSProperties } from "react";
import type { Point } from "../types";
import { savannaSketches } from "../content/savannaSketches";
import { Layer, Pivot, PositionedInk, inFigma, type MotionProps } from "./savannaMotionParts";
import { HippoRoar, HippoScatter } from "./HippoSketchMotion";
import { PorcupineQuillMotion } from "./PorcupineQuillMotion";
import "./savanna-sketch-motion.css";

const soilPieces = [
  "M-6 0Q-8-3-3-5L3-6 7-2 4 3-2 4Z",
  "M-5 1-6-2-2-5 4-4 6 0 3 4-3 4Z",
  "M-4 1Q-5-4 0-4Q5-5 6-1L4 3Q0 5-4 1Z",
];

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
  return (
    <>
      <defs>
        <linearGradient id={holeFill} x2="0" y2="1">
          <stop stopColor="#5f391e" />
          <stop offset=".63" stopColor="#a06b3c" />
          <stop offset="1" stopColor="#bc8450" />
        </linearGradient>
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
          <ellipse cx="-20" cy="0" rx="19" ry="10" fill="#e9c08b" />
          <ellipse cx="3" cy="-4" rx="24" ry="13" fill="#ebc494" />
          <ellipse cx="23" cy="2" rx="17" ry="9" fill="#dfb27c" />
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
  return (
    <>
      <Layer asset={asset} name="sky" bleed />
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
    </>
  );
}

function FennecListen({ asset, ink }: MotionProps) {
  return (
    <>
      <Layer asset={asset} name="sky" bleed />
      <Layer asset={asset} name="sun" className="savanna-sun savanna-sun--after-listen" />
      <Layer asset={asset} name="ground" bleed />
      <Layer asset={asset} name="sand" className="savanna-sand-relief" />
      <g className="savanna-listen-waves" fill="none" stroke="#b18153" strokeWidth={2.8} strokeLinecap="round">
        <path d="M88 282q-11 14 0 29m-9-38q-16 23 0 46m233-37q11 14 0 29m9-38q16 23 0 46" />
      </g>
      <Pivot x={201} y={516} className="savanna-listen-turn">
        <Pivot x={201} y={516} className="savanna-breathe">
          <PositionedInk from={{ x: 23, y: 228 }} to={{ x: 90, y: 209 }} scale={0.61647}>
            {ink}
          </PositionedInk>
          <Layer asset={asset} name="body" />
        </Pivot>
      </Pivot>
      <g
        className="savanna-heat"
        fill="none"
        stroke="#e88649"
        strokeWidth={3.1}
        strokeLinecap="round"
      >
        <path d="M116 261q-8-7 0-14t0-14m18 12q-8-7 0-14t0-14m147 25q8-7 0-14t0-14m17 49q8-7 0-14t0-14" />
      </g>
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
      viewBox="47 190.88 304.634 344.76"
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

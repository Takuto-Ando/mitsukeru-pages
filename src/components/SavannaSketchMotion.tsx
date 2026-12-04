import type { CSSProperties, ReactNode } from "react";
import type { Point, Stroke } from "../types";
import { assetPath } from "../content/artwork";
import { figmaDrawingCard, savannaSketchAssets } from "../content/sketchPresentation";
import { savannaSketches } from "../content/savannaSketches";
import { porcupineQuillPositions } from "../content/porcupineInk";
import { getStrokeStyle } from "../drawing/styles";
import "./savanna-sketch-motion.css";

function Layer({ asset, name, className }: {
  asset: string;
  name: string;
  className?: string;
}) {
  return (
    <image
      href={assetPath(`${savannaSketchAssets}${asset}-${name}.svg`)}
      width={402}
      height={874}
      preserveAspectRatio="none"
      className={className}
    />
  );
}

function Pivot({ x, y, className, children }: {
  x: number;
  y: number;
  className: string;
  children: ReactNode;
}) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <g className={className}>
        <g transform={`translate(${-x} ${-y})`}>{children}</g>
      </g>
    </g>
  );
}

function PositionedInk({ from, to, scale, children }: {
  from: Point;
  to: Point;
  scale: number;
  children: ReactNode;
}) {
  return (
    <g transform={`translate(${to.x} ${to.y}) scale(${scale}) translate(${-from.x} ${-from.y})`}>
      {children}
    </g>
  );
}

function inFigma({ x, y }: Point, drawingHeight: number) {
  return {
    x: figmaDrawingCard.x + x * figmaDrawingCard.width / 600,
    y: figmaDrawingCard.y + y * figmaDrawingCard.height / drawingHeight,
  };
}

type MotionProps = {
  asset: string;
  ink: ReactNode;
  strokes: Stroke[];
  drawingHeight: number;
};

function MeerkatDig({ asset, ink, strokes, drawingHeight }: MotionProps) {
  const claws = strokes.flatMap((stroke) =>
    stroke.map((point) => inFigma(point, drawingHeight)),
  );
  const tip = claws.reduce<Point | undefined>((best, point) => {
    const onClaw = point.y >= 366 && point.x > 70 && point.x < 331;
    return onClaw && (!best || point.y > best.y) ? point : best;
  }, undefined) ?? { x: 201, y: 458 };
  const hands = [
    { side: "left", matrix: [-0.5231, -0.1631, 0.1631, -0.5231, 156.58, 613.16] },
    { side: "right", matrix: [0.5231, -0.1631, -0.1631, -0.5231, 237.64, 616.16] },
  ];
  const style = {
    "--dig-reach": `${Math.min(55, Math.max(14, 36 - (tip.y - 458) * 0.22))}px`,
  } as CSSProperties;
  return (
    <g style={style}>
      <Layer asset={asset} name="soil" />
      {hands.map(({ side, matrix: [a, b, c, d, e, f] }) => {
        const x = Math.min(298, Math.max(91, a * tip.x + c * tip.y + e));
        const y = Math.max(210, b * tip.x + d * tip.y + f - 15);
        return (
          <g key={side} className={`savanna-dig-${side}`}>
            <ellipse className="savanna-hole" cx={x} cy={y} rx={35} ry={24} fill="#946037" />
            <ellipse className="savanna-hole-rim" cx={x} cy={y + 8} rx={38} ry={20} fill="#be8650" />
            <path
              className="savanna-soil-pile"
              d={`M${x - 45},${y + 39} q18,-17 35,-13 q15,-17 45,2 q10,4 15,12 q-48,13 -95,-1z`}
              fill="#c08e52"
            />
            <g className="savanna-dig-hand">
              <Layer asset={asset} name={side} />
              <g transform={`matrix(${[a, b, c, d, e, f].join(" ")})`}>{ink}</g>
            </g>
            {Array.from({ length: 9 }, (_, i) => (
              <ellipse
                key={i}
                className="savanna-dig-particle"
                cx={x}
                cy={y + 13}
                rx={2.3 + i % 3}
                ry={2 + i % 2}
                fill={i % 2 ? "#b27d46" : "#d89f60"}
                style={{
                  "--particle-delay": `${(i % 4) * 44}ms`,
                  "--scatter-x": `${(i - 4) * 12}px`,
                  "--scatter-up": `${-19 - i % 4 * 13}px`,
                } as CSSProperties}
              />
            ))}
          </g>
        );
      })}
    </g>
  );
}

function MeerkatGlasses({ asset, ink }: MotionProps) {
  return (
    <>
      <Layer asset={asset} name="sky" />
      <Layer asset={asset} name="sun" className="savanna-sun" />
      <Pivot x={200} y={538} className="savanna-breathe">
        <Layer asset={asset} name="face" />
        <PositionedInk from={{ x: 22, y: 237 }} to={{ x: 78.023, y: 298.315 }} scale={0.67587}>
          {ink}
        </PositionedInk>
        <Layer asset={asset} name="eyes" />
        <Layer asset={asset} name="glasses" className="savanna-glasses" />
        <path
          className="savanna-glint"
          d="M274 344q2 9 11 11q-9 2-11 11q-2-9-11-11q9-2 11-11z"
          fill="#fffaf0"
        />
      </Pivot>
    </>
  );
}

function MeerkatWatch({ asset, ink, strokes, drawingHeight }: MotionProps) {
  const from = { x: -99.089, y: -68.555 };
  const to = { x: 115, y: 224 };
  const scale = 0.43989;
  const tailTip = strokes
    .flatMap((stroke) => stroke.map((point) => inFigma(point, drawingHeight)))
    .reduce<Point | undefined>((best, point) => {
      const nearTailEnd = point.x >= 195 && point.x < 367 && point.y >= 423;
      return nearTailEnd && (!best || point.x > best.x) ? point : best;
    }, undefined);
  const tip = tailTip
    ? {
        x: to.x + (tailTip.x - from.x) * scale,
        y: to.y + (tailTip.y - from.y) * scale,
      }
    : { x: 296, y: 492 };
  const attachmentY = 409;
  const groundY = Math.max(463, tip.y);
  const tailStretch = (groundY - attachmentY) / (tip.y - attachmentY);
  return (
    <>
      <Layer asset={asset} name="sky" />
      <Pivot x={tip.x} y={groundY} className="savanna-tail-grounded">
        <g transform={`translate(0 ${attachmentY}) scale(1 ${tailStretch}) translate(0 ${-attachmentY})`}>
          <PositionedInk from={from} to={to} scale={scale}>{ink}</PositionedInk>
        </g>
      </Pivot>
      <Pivot x={161} y={501} className="savanna-watch">
        <Pivot x={161} y={501} className="savanna-breathe">
          <Layer asset={asset} name="body" />
        </Pivot>
      </Pivot>
    </>
  );
}

function FennecListen({ asset, ink }: MotionProps) {
  return (
    <>
      <Layer asset={asset} name="sky" />
      <Layer asset={asset} name="sun" className="savanna-sun savanna-sun--after-listen" />
      <Layer asset={asset} name="ground" />
      <Layer asset={asset} name="sand" />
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
      <g className="savanna-desert-rise">
        <Layer asset={asset} name="sky" />
        <Layer asset={asset} name="sand" className="savanna-ground-flow" />
      </g>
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

function HippoScatter({ asset, ink, strokes, drawingHeight }: MotionProps) {
  const tail = strokes.flatMap((stroke) =>
    stroke.map((point) => inFigma(point, drawingHeight)),
  );
  const end = tail.reduce((best, point) =>
    point.y > best.y && point.x > 154 && point.x < 251 ? point : best,
    { x: 203, y: 402 },
  );
  const scale = 0.60613;
  const tip = {
    x: 73 + (end.x + 12) * scale,
    y: Math.min(455, 240 + (end.y - 183) * scale),
  };
  return (
    <>
      <Layer asset={asset} name="sky" />
      <Layer asset={asset} name="ground" />
      <Layer asset={asset} name="body" />
      <Pivot x={203.3} y={299} className="savanna-hippo-tail">
        <PositionedInk from={{ x: -12, y: 183 }} to={{ x: 73, y: 240 }} scale={scale}>
          {ink}
        </PositionedInk>
        <g transform={`translate(${tip.x} ${tip.y})`}>
          <path
            className="savanna-tail-mark"
            d="M-8-7q9-3 16 0l-2 8q10 12 1 12q-5 0-7-7q-5 8-8-1z"
            fill="#815032"
          />
        </g>
      </Pivot>
      {Array.from({ length: 16 }, (_, i) => (
        <path
          key={i}
          className="savanna-splash"
          d={`M${tip.x},${tip.y + 19} q5,-8 11,-2 q4,9 -7,11 q-8,-1 -4,-9z`}
          fill={i % 3 ? "#815032" : "#633d2c"}
          style={{
            "--splash-delay": `${2 + i * 0.14}s`,
            "--scatter-x": `${(i % 2 ? -1 : 1) * (33 + i % 7 * 14)}px`,
            "--scatter-up": `${-28 - i % 6 * 12}px`,
            "--scatter-land": `${506 - tip.y - (i % 5) * 6}px`,
          } as CSSProperties}
        />
      ))}
    </>
  );
}

function HippoRoar({ asset, ink }: MotionProps) {
  return (
    <>
      <Layer asset={asset} name="sky" />
      <path d="M47 474h305v62H47z" fill="#ad8253" />
      <Pivot x={351.6} y={489} className="savanna-roar">
        <Layer asset={asset} name="body" />
        <PositionedInk from={{ x: 31.912, y: 200.445 }} to={{ x: 55, y: 234 }} scale={0.5443}>
          {ink}
        </PositionedInk>
      </Pivot>
      <Layer asset={asset} name="water" className="savanna-hippo-water" />
      <g
        className="savanna-roar-lines"
        stroke="#fffbed"
        fill="none"
        strokeWidth={3.2}
        strokeLinecap="round"
      >
        <path d="M59 287l21 13m-24 28l16 5m-16 29l15-2m79-108l5-16m26 21l12-17m14 51l20-11m-15 39l26-3m-21 26l25 10" />
      </g>
    </>
  );
}

function userQuill(stroke: Stroke, reach: number, drawingHeight: number) {
  const points = stroke.map((point) => inFigma(point, drawingHeight));
  const project = ({ x, y }: Point) => x * 0.57 - y * 0.82;
  const base = points.reduce((a, b) => project(a) < project(b) ? a : b);
  const tip = points.reduce((a, b) => project(a) > project(b) ? a : b);
  const dx = tip.x - base.x, dy = tip.y - base.y;
  const length = Math.hypot(dx, dy);
  if (length < 1.2) return;
  const scale = reach / length;
  const step = Math.max(1, Math.floor(points.length / 44));
  const projected = points.filter((_, index) => index % step === 0 || index === points.length - 1);
  return projected.map(({ x, y }, index) => {
    const px = x - base.x, py = y - base.y;
    const along = (px * dx + py * dy) * scale / length;
    const across = (py * dx - px * dy) * scale / length;
    return `${index ? "L" : "M"}${along.toFixed(2)} ${across.toFixed(2)}`;
  }).join(" ");
}

function PorcupineQuills({ asset, strokes, drawingHeight }: MotionProps) {
  const drawn = strokes.filter((stroke) => stroke.length > 1 && !getStrokeStyle(stroke)?.fill);
  return (
    <>
      <Layer asset={asset} name="sky" className="savanna-quills-sky" />
      <Layer asset={asset} name="ground" />
      <Layer asset={asset} name="body" />
      {drawn.length > 0 && porcupineQuillPositions.map(([x, y, dx, dy], index) => {
        const stroke = drawn[index % drawn.length];
        const reach = Math.hypot(dx, dy);
        const path = userQuill(stroke, reach, drawingHeight);
        if (!path) return null;
        const pen = getStrokeStyle(stroke);
        return (
          <g key={index} transform={`translate(${x} ${y}) rotate(${Math.atan2(dy, dx) * 180 / Math.PI})`}>
            <path
              className="savanna-grown-quill"
              d={path}
              fill="none"
              stroke={pen?.color ?? "#55443c"}
              strokeWidth={Math.max(2.4, (pen?.width ?? 7) * 0.47)}
              strokeLinecap="round"
              strokeLinejoin="round"
              style={{ animationDelay: `${0.6 + index * 0.105}s` }}
            />
          </g>
        );
      })}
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
  "porcupine-quills": PorcupineQuills,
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

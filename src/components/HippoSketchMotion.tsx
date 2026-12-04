import type { CSSProperties } from "react";
import type { Point } from "../types";
import {
  inFigma,
  Layer,
  Pivot,
  PositionedInk,
  type MotionProps,
} from "./savannaMotionParts";
import "./hippo-sketch-motion.css";

const rearTail = {
  from: { x: -12, y: 183 },
  to: { x: 73, y: 240 },
  pivot: { x: 203.3, y: 299 },
  scale: 0.60613,
};

// A single wet sheet splits into streaks. Each streak falls into a spreading puddle.
const mudStreaks = [
  { x: -133, rise: 52, size: 0.65, angle: -75, ground: 512 },
  { x: 129, rise: 67, size: 0.67, angle: 75, ground: 503 },
  { x: -106, rise: 79, size: 0.84, angle: -63, ground: 518 },
  { x: 105, rise: 42, size: 0.95, angle: 64, ground: 516 },
  { x: -81, rise: 41, size: 1.12, angle: -58, ground: 504 },
  { x: 88, rise: 74, size: 0.73, angle: 54, ground: 527 },
  { x: -55, rise: 64, size: 0.7, angle: -39, ground: 524 },
  { x: 51, rise: 47, size: 1.17, angle: 41, ground: 513 },
  { x: -29, rise: 32, size: 0.92, angle: -22, ground: 515 },
  { x: 20, rise: 22, size: 0.88, angle: 20, ground: 525 },
];

function MudBurst({ tip }: { tip: Point }) {
  return (
    <g className="hippo-mud" transform={`translate(${tip.x} ${tip.y})`}>
      <g className="hippo-mud-sheet">
        <path
          d="M-6-10C0-16 6-10 9-3C13 8 24 13 29 19C35 26 45 25 50 30C54 34 51 38 45 37C38 36 36 43 32 41C26 37 25 32 21 33C17 34 19 49 13 51C5 53 12 38 4 36C-1 36-2 49-7 47C-13 45-10 32-18 32C-24 32-27 39-32 36C-40 32-43 38-50 33C-56 29-51 26-46 26C-35 26-30 19-22 13C-13 7-11-5-6-10Z"
          fill="#75482f"
        />
        <path
          d="M-5 3C-3 13-14 23-30 26C-22 26-18 30-12 26C-5 21-3 17-2 12C2 21 11 28 23 28C12 23 9 16 7 8C4 1-2-3-5 3Z"
          fill="#b97b4e"
          opacity=".74"
        />
        <path
          d="M-26 28Q-35 28-40 31M25 29Q32 30 35 34"
          fill="none"
          stroke="#d19362"
          strokeWidth="2"
          strokeLinecap="round"
        />
      </g>
      {mudStreaks.map(({ x, rise, size, angle, ground }, index) => {
        const fall = ground - tip.y;
        const style = {
          "--mud-delay": `${(index % 5) * 16}ms`,
          "--mud-short-x": `${x * 0.23}px`,
          "--mud-high-x": `${x * 0.68}px`,
          "--mud-x": `${x}px`,
          "--mud-rise": `${-rise}px`,
          "--mud-fall": `${fall}px`,
          "--mud-angle": `${angle}deg`,
        } as CSSProperties;
        return (
          <g key={x} style={style}>
            <g className="hippo-mud-streak">
              <g transform={`scale(${size})`}>
                <path
                  d="M-3-13C1-17 7-13 7-6C6 1 3 3 3 8C3 12-1 16-4 22C-7 20-4 13-5 9C-6 5-7 1-6-4C-6-8-5-11-3-13Z"
                  fill={index % 3 ? "#805033" : "#6f412b"}
                />
                <path
                  d="M0-11Q4-12 4-6Q4-1 1 3Q3-6 0-11Z"
                  fill="#c48656"
                />
              </g>
            </g>
            <g transform={`translate(${x} ${fall})`}>
              <g className="hippo-mud-puddle">
                <path
                  d="M-29 3C-24-1-17 1-13-3C-10-7-5-4 2-4C8-3 13-7 17-4C20-2 24-3 27-1C32 1 29 4 24 5C17 6 17 7 12 8C3 8-2 5-8 7C-21 10-34 6-29 3Z"
                  transform={`scale(${size})`}
                  fill="#805132"
                />
                <path
                  d="M-15 1C-8 0-4-2 1-1C6 0 10-2 14-2"
                  transform={`scale(${size})`}
                  fill="none"
                  stroke="#ba8053"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                  opacity=".72"
                />
              </g>
            </g>
          </g>
        );
      })}
    </g>
  );
}

export function HippoScatter({ asset, ink, strokes, drawingHeight }: MotionProps) {
  const points = strokes.flatMap((stroke) =>
    stroke.map((point) => inFigma(point, drawingHeight)),
  );
  const end = points.reduce<Point | undefined>((best, point) => {
    const onTail = point.x > 128 && point.x < 277 && point.y >= 276;
    return onTail && (!best || point.y > best.y) ? point : best;
  }, undefined) ?? { x: 203, y: 402 };
  const { from, to, scale, pivot } = rearTail;
  const tip = {
    x: to.x + (end.x - from.x) * scale,
    y: to.y + (end.y - from.y) * scale,
  };
  return (
    <g className="hippo-tail-scene">
      <rect x="45" y="189" width="310" height="348" fill="#a2d2c1" />
      <path d="M45 465H355V537H45Z" fill="#b7a276" />
      <Layer asset={asset} name="sky" />
      <Layer asset={asset} name="ground" />
      <Layer asset={asset} name="body" />
      <Pivot {...pivot} className="savanna-hippo-tail">
        <PositionedInk from={from} to={to} scale={scale}>
          {ink}
        </PositionedInk>
        <g transform={`translate(${tip.x} ${tip.y})`}>
          <g className="hippo-mud-tail">
            <path
              d="M-8-9Q1-14 7-7C7-1 13 3 13 9C13 17 8 15 8 11C7 8 4 9 4 12C4 18-2 18-2 13C-2 9-5 8-7 10C-12 13-15 9-12 4C-10 1-11-4-8-9Z"
              fill="#75482f"
            />
            <path d="M-7-5Q-3-8 2-6Q4-3 5 0" stroke="#bd8455" strokeWidth="1.5" strokeLinecap="round" fill="none" />
          </g>
        </g>
      </Pivot>
      <MudBurst tip={tip} />
    </g>
  );
}

const roarFoot = { x: 344, y: 481 };

function RoarPressure() {
  return (
    <>
      <g fill="none" stroke="#fffdf5" transform="translate(127 347) rotate(-14)">
        {[0, 135, 270].map((offset) => (
          <g
            key={offset}
            className="hippo-roar-ring"
            style={{ "--ring-offset": `${offset}ms` } as CSSProperties}
          >
            <ellipse rx="43" ry="61" strokeWidth="2.7" />
            <ellipse rx="47" ry="66" strokeWidth="1" opacity=".45" />
          </g>
        ))}
      </g>
      <g className="hippo-roar-speed" fill="none" stroke="#fff8e9" strokeLinecap="round">
        <path
          d="M52 209l43 48M91 193l33 58M175 192l-4 42M230 192l-32 51M309 202l-60 57M347 237l-64 33M351 295l-47 17M351 425l-49-18M333 526l-54-56M258 536l-26-41M151 532l7-44M73 526l35-52M47 457l36-24M47 291l37 27"
          strokeWidth="2.5"
        />
        <path
          d="M65 195l50 63M198 193l-13 39M347 267l-61 24M350 478l-45-36M280 534l-26-37M105 531l14-31M49 230l39 40M48 420l37-15"
          strokeWidth="1.15"
          opacity=".68"
        />
      </g>
    </>
  );
}

export function HippoRoar({ asset, ink }: MotionProps) {
  return (
    <g className="hippo-roar-scene">
      <rect x="45" y="189" width="310" height="348" fill="#a2d2c1" />
      <Layer asset={asset} name="sky" />
      <path d="M45 474H355V537H45Z" fill="#ad8253" />
      <g className="hippo-roar-camera">
        <Pivot {...roarFoot} className="hippo-roar-pose">
          <Pivot {...roarFoot} className="hippo-roar-pant">
            <Layer asset={asset} name="body" />
            <PositionedInk from={{ x: 31.912, y: 200.445 }} to={{ x: 55, y: 234 }} scale={0.5443}>
              {ink}
            </PositionedInk>
          </Pivot>
        </Pivot>
        <RoarPressure />
      </g>
      <Layer asset={asset} name="water" className="hippo-roar-water" />
    </g>
  );
}

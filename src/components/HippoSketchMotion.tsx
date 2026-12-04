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

const tailSwingDuration = 5400;

// Times are percentages of the tail swing. Between turns, the spray follows the sweep.
const mudSprays = [
  { at: 0, angle: 0, speed: 0.1, direction: -1 },
  { at: 7, angle: 4, speed: 0.15, direction: -1 },
  { at: 19, angle: -3, speed: 0.25, direction: 1 },
  { at: 27, angle: 3.5, speed: 0.38, direction: -1 },
  { at: 33, angle: 10.5, speed: 0.45, direction: 1 },
  { at: 39.5, angle: -19, speed: 0.6, direction: 1 },
  { at: 46, angle: -0.5, speed: 0.72, direction: -1 },
  { at: 51.5, angle: -0.5, speed: 0.8, direction: 1 },
  { at: 56.5, angle: -0.5, speed: 0.83, direction: -1 },
  { at: 61.5, angle: -0.5, speed: 0.85, direction: 1 },
  { at: 66.5, angle: -0.5, speed: 0.88, direction: -1 },
  { at: 71, angle: -0.5, speed: 0.92, direction: 1 },
  { at: 75, angle: -0.5, speed: 0.94, direction: -1 },
  { at: 79, angle: -0.5, speed: 0.96, direction: 1 },
  { at: 83, angle: -0.5, speed: 0.98, direction: -1 },
  { at: 87, angle: -0.5, speed: 1, direction: 1 },
  { at: 91, angle: -0.5, speed: 1, direction: -1 },
  { at: 95, angle: 12.5, speed: 0.66, direction: 1 },
  { at: 98.5, angle: -6, speed: 0.3, direction: -1 },
];

const mudStreaks = [
  { x: -133, rise: 52, size: 0.65, angle: -75, ground: 512 },
  { x: 129, rise: 67, size: 0.67, angle: 75, ground: 503 },
  { x: -106, rise: 79, size: 0.84, angle: -63, ground: 518 },
  { x: 105, rise: 42, size: 0.95, angle: 64, ground: 516 },
  { x: -81, rise: 41, size: 1.12, angle: -58, ground: 504 },
  { x: 88, rise: 74, size: 0.73, angle: 54, ground: 527 },
  { x: -55, rise: 64, size: 0.7, angle: -39, ground: 524 },
];

function MudSpray({ tip }: { tip: Point }) {
  const { pivot } = rearTail;
  const dx = tip.x - pivot.x;
  const dy = tip.y - pivot.y;
  return (
    <g className="hippo-mud" aria-hidden="true">
      {mudSprays.map(({ at, angle, speed, direction }) => {
        const radians = (angle * Math.PI) / 180;
        const origin = {
          x: pivot.x + dx * Math.cos(radians) - dy * Math.sin(radians),
          y: pivot.y + dx * Math.sin(radians) + dy * Math.cos(radians),
        };
        const count = 2 + Math.floor(speed * 5);
        const distance = 0.15 + speed * 0.8;
        const flight = 945 - speed * 480;
        return (
          <g key={at} transform={`translate(${origin.x} ${origin.y})`}>
            {mudStreaks.slice(0, count).map((streak, index) => {
              const reach = (streak.x + direction * 29) * distance;
              const x = Math.max(
                52 - origin.x,
                Math.min(347 - origin.x, reach),
              );
              const fall = streak.ground - origin.y;
              const delay = (tailSwingDuration * at) / 100 + index * 13;
              const style = {
                "--mud-delay": `${delay}ms`,
                "--mud-flight": `${flight}ms`,
                "--mud-short-x": `${x * 0.23}px`,
                "--mud-high-x": `${x * 0.68}px`,
                "--mud-x": `${x}px`,
                "--mud-rise": `${-streak.rise * distance}px`,
                "--mud-fall": `${fall}px`,
                "--mud-angle": `${streak.angle}deg`,
              } as CSSProperties;
              return (
                <g key={streak.x} style={style}>
                  <g className="hippo-mud-streak">
                    <g transform={`scale(${streak.size})`}>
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
                  {index < 2 && (
                    <g
                      transform={`translate(${x} ${fall}) scale(${streak.size})`}
                    >
                      <path
                        className="hippo-mud-puddle"
                        d="M-29 3C-24-1-17 1-13-3C-10-7-5-4 2-4C8-3 13-7 17-4C20-2 24-3 27-1C32 1 29 4 24 5C17 6 17 7 12 8C3 8-2 5-8 7C-21 10-34 6-29 3Z"
                        fill="#805132"
                      />
                    </g>
                  )}
                </g>
              );
            })}
          </g>
        );
      })}
    </g>
  );
}

export function HippoScatter({
  asset,
  ink,
  strokes,
  drawingHeight,
}: MotionProps) {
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
    <g
      style={
        { "--hippo-tail-duration": `${tailSwingDuration}ms` } as CSSProperties
      }
    >
      <rect x="45" y="189" width="310" height="348" fill="#a2d2c1" />
      <path d="M45 465H355V537H45Z" fill="#b7a276" />
      <Layer asset={asset} name="sky" />
      <Layer asset={asset} name="ground" />
      <Layer asset={asset} name="body" />
      <MudSpray tip={tip} />
      <Pivot {...pivot} className="savanna-hippo-tail">
        <PositionedInk from={from} to={to} scale={scale}>
          {ink}
        </PositionedInk>
      </Pivot>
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

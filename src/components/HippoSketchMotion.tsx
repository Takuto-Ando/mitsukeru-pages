import { useId, type CSSProperties } from "react";
import type { Point } from "../types";
import { GroundTexture } from "./GroundTexture";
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
const rearLegBase = 452;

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

const mudSplats = [
  {
    body: "M-15-4C-18-8-13-10-8-8C-3-6-5-15 0-15C5-15 3-9 8-8C13-8 18-4 16 0C14 5 7 1 6 6C5 11 0 13-4 10C-8 7-3 4-8 3C-13 2-10-1-15-4ZM13 9C17 6 20 12 16 14C13 16 10 12 13 9Z",
    sheen: "M-10-5C-6-5-4-2-1-4C1-5 1-8 3-8C6-8 3-3 7-3C9-3 11-2 11 0",
  },
  {
    body: "M-13-11C-15-17-7-15-5-11C-2-7 1-2 6-3C9-4 9-11 13-9C17-8 13-2 14 1C14 5 9 7 5 6C1 5 3 13-2 15C-7 17-7 10-7 7C-8 3-12 5-15 1C-18-3-10-5-13-11ZM11 10C16 8 18 13 15 15C12 17 9 14 11 10Z",
    sheen: "M-9-10C-8-6-6 2-1 2C3 2 5 1 7 2",
  },
  {
    body: "M-19-1C-19-5-12-5-9-7C-5-10-4-15 0-13C4-12 0-6 5-5C9-4 13-8 17-5C21-2 17 3 12 3C8 2 7 4 9 7C12 12 5 14 1 11C-2 9-1 3-6 5C-11 7-18 4-19-1ZM-16 10C-13 8-10 11-12 14C-14 17-19 13-16 10Z",
    sheen: "M-13-1C-9 0-7-4-3-4C0-4 1-1 6-1C9 0 12-2 14-2",
  },
  {
    body: "M-9-14C-6-18-2-16-1-11C0-7-1-4 4-4C9-6 13-2 12 2C11 6 7 5 6 9C5 15 2 18-2 14C-6 12-1 7-5 4C-7 2-13 4-15 0C-18-5-10-7-9-14ZM11-11C14-15 19-10 16-7C13-4 9-8 11-11Z",
    sheen: "M-7-10C-7-6-9-3-7-1C-5 1-1 0 1 3",
  },
];

const mudPuddles = [
  {
    body: "M-31 2C-28-3-20 0-15-4C-10-8-7-3-2-5C4-8 11-8 15-4C19-1 25-6 29-2C34 2 22 4 20 7C16 12 8 5 2 8C-5 12-11 8-15 6C-20 4-35 8-31 2ZM-27 9C-23 8-19 10-24 12C-29 13-32 11-27 9Z",
    sheen: "M-17 1C-12 1-9-3-4-2C2-1 7-5 12-3M18 1C20 0 22 0 24 0",
  },
  {
    body: "M-28-2C-23-6-16 0-11-4C-7-8-2-8 3-5C8-2 14-6 17-3C20 0 25-2 30 0C36 3 27 8 19 6C14 5 13 10 7 10C1 10 0 6-6 8C-13 10-17 3-22 4C-29 6-32 2-28-2ZM22 10C24 8 30 8 30 10C30 13 20 14 22 10Z",
    sheen: "M-20 0C-15 2-10-2-6-3C-1-4 3-1 7-1M13 2C16 1 20 2 23 3",
  },
  {
    body: "M-30 3C-30-1-20-1-16-3C-12-5-14-8-9-8C-5-9-2-5 2-5C7-5 13-9 17-6C19-4 17-2 21-2C26-3 34-2 34 1C34 4 26 5 22 4C15 3 13 8 8 9C3 10 1 6-3 6C-9 7-12 11-18 7C-22 4-30 7-30 3ZM-36-3C-33-5-28-4-29-2C-31 1-37-1-36-3Z",
    sheen: "M-19 1C-13 0-11-4-8-4C-5-4-3-1 1-1C6-1 9-4 13-4",
  },
];

function MudSpray({ tip }: { tip: Point }) {
  const { pivot } = rearTail;
  const dx = tip.x - pivot.x;
  const dy = tip.y - pivot.y;
  return (
    <g className="hippo-mud" aria-hidden="true">
      {mudSprays.map(({ at, angle, speed, direction }, sprayIndex) => {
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
              const stretch = Math.min(
                (Math.hypot(x, streak.rise * distance) / flight) * 1.85,
                0.62,
              );
              const delay = (tailSwingDuration * at) / 100 + index * 13;
              const splat = mudSplats[(sprayIndex + index) % mudSplats.length];
              const puddle =
                mudPuddles[(sprayIndex + index) % mudPuddles.length];
              const style = {
                "--mud-delay": `${delay}ms`,
                "--mud-flight": `${flight}ms`,
                "--mud-short-x": `${x * 0.23}px`,
                "--mud-high-x": `${x * 0.68}px`,
                "--mud-x": `${x}px`,
                "--mud-rise": `${-streak.rise * distance}px`,
                "--mud-fall": `${fall}px`,
                "--mud-angle": `${streak.angle}deg`,
                "--mud-stretch": stretch,
              } as CSSProperties;
              return (
                <g key={streak.x} style={style}>
                  <g className="hippo-mud-streak">
                    <g transform={`scale(${streak.size})`}>
                      <g className="hippo-mud-shape">
                        <path
                          d={splat.body}
                          fill={index % 3 ? "#805033" : "#6f412b"}
                        />
                        <path
                          d={splat.sheen}
                          fill="none"
                          stroke="#c48656"
                          strokeWidth="2.2"
                          strokeLinecap="round"
                        />
                      </g>
                    </g>
                  </g>
                  {index < 2 && (
                    <g
                      transform={`translate(${x} ${fall}) scale(${streak.size})`}
                    >
                      <g className="hippo-mud-puddle">
                        <path d={puddle.body} fill="#805132" />
                        <path
                          d={puddle.sheen}
                          fill="none"
                          stroke="#ba8053"
                          strokeWidth="1.8"
                          strokeLinecap="round"
                        />
                      </g>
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
  const bodyClip = useId();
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
      <defs>
        <g id={`${bodyClip}-art`}>
          <Layer asset={asset} name="body" />
        </g>
        <clipPath id={`${bodyClip}-torso`}>
          <rect width="402" height={rearLegBase + 1} />
        </clipPath>
        <clipPath id={`${bodyClip}-feet`}>
          <rect y={rearLegBase} width="402" height={874 - rearLegBase} />
        </clipPath>
      </defs>
      <Pivot x={pivot.x} y={rearLegBase} className="hippo-tail-breathing">
        <use href={`#${bodyClip}-art`} clipPath={`url(#${bodyClip}-torso)`} />
      </Pivot>
      <use href={`#${bodyClip}-art`} clipPath={`url(#${bodyClip}-feet)`} />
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
      <GroundTexture x={45} y={474} width={310} height={63} color="#74543b" />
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

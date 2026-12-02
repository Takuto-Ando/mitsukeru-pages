import { useId, type ReactNode } from "react";
import { motion } from "motion/react";
import type { Scene } from "../content/scenes";
import { SceneRegions } from "./ObservationScene";

// Same body and head coordinates as the drawing asset. Only the neck bends
// while the head and the user's beak move together.
function bodyPath(lift: number) {
  return [
    "M100 372Q141 314 276 340Q339 372 354 324",
    `Q372 ${295 + lift / 4} 328 ${271 + lift / 2}`,
    `Q254 ${228 + lift} 301 ${181 + lift}`,
    `Q341 ${143 + lift} 419 ${170 + lift}`,
    `Q477 ${177 + lift} 471 ${216 + lift}`,
    `Q452 ${241 + lift} 418 ${231 + lift}`,
    `Q370 ${193 + lift} 344 ${217 + lift}`,
    `Q336 ${237 + lift} 383 ${259 + lift / 2}`,
    "Q452 310 399 372Q369 419 277 421Q157 418 100 372Z",
  ].join(" ");
}

export function FlamingoShrimpBite({
  scene,
  drawingClip,
  unrestrictedDrawing,
  children,
}: {
  scene: Scene;
  drawingClip: string;
  unrestrictedDrawing: boolean;
  children: ReactNode;
}) {
  const outsideBeak = useId();
  // The uppermost head control point stays at y=71 in the 600-unit frame.
  const headPositions = [0, 60, 60, -72];
  const transition = { duration: 1.7, times: [0, 0.34, 0.53, 1] };

  return (
    <g
      data-testid="flamingo-shrimp-bite"
      stroke="#514844"
      strokeWidth="5"
      strokeLinejoin="round"
      strokeLinecap="round"
    >
      <ellipse cx="300" cy="510" rx="205" ry="13" fill="#eee4d1" />
      <path
        d="M256 414L252 494L260 548L283 549M294 412L326 474L290 504"
        fill="none"
      />
      <motion.g
        data-testid="flamingo-shrimp"
        initial={{ x: 574, y: 346, opacity: 0 }}
        animate={{
          x: [574, 520, 513, 513],
          y: [346, 322, 310, 309],
          opacity: [0, 1, 1, 0],
        }}
        transition={{ duration: 1.1, times: [0, 0.4, 0.83, 1] }}
        stroke="#ab5149"
        strokeWidth="2"
      >
        <path
          d="M-14 -6Q-1 -17 13 -6Q20 5 8 11L2 5Q10 3 7 -2Q0 -6 -8 1L-16 7L-13 0L-20 -5Z"
          fill="#ee8e76"
        />
        <path d="M3 -8L1 -3M9 -7L7 -2M13 -5L23 -12M15 -2L24 -5" fill="none" />
        <circle cx="12" cy="-3" r="1" fill="#514844" stroke="none" />
      </motion.g>
      <motion.path
        initial={{ d: bodyPath(0) }}
        animate={{ d: headPositions.map(bodyPath) }}
        transition={transition}
        fill="#eab6a6"
      />
      {unrestrictedDrawing && (
        <>
          <mask
            id={outsideBeak}
            x="0"
            y="0"
            width="600"
            height="600"
            maskUnits="userSpaceOnUse"
          >
            <rect width="600" height="600" fill="white" />
            <g fill="black" stroke="none">
              <SceneRegions scene={scene} />
            </g>
          </mask>
          <g mask={`url(#${outsideBeak})`} stroke="none">
            {children}
          </g>
        </>
      )}
      <motion.g
        data-testid="flamingo-head"
        initial={{ y: 0 }}
        animate={{ y: headPositions }}
        transition={transition}
      >
        <ellipse
          cx="436"
          cy="195"
          rx="9"
          ry="10"
          fill="#302e2e"
          strokeWidth="4"
        />
        <g clipPath={drawingClip} data-testid="user-lines" stroke="none">
          {children}
        </g>
      </motion.g>
    </g>
  );
}

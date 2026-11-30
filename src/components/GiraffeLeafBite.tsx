import { useId, type CSSProperties, type ReactNode } from "react";
import { assetPath } from "../content/artwork";
import type { Point, Stroke } from "../types";
import "./giraffe-leaf-bite.css";

// Coordinates within the Figma branch group, mapped to the drawing's scene.
const branch = { x: 440, y: 8, width: 126 * 1.36, height: 205 * 1.26 };
const mouth = { x: 326, y: 305 };
export const giraffeJawBottom = 348;
const firstBiteAt = 1650;
const biteDuration = 2250;
const leaves = [
  { asset: "giraffe-result-leaf.svg", x: 49.6, y: 184.1 },
  { asset: "giraffe-result-leaf-2.svg", x: 69.1, y: 170.5 },
  { asset: "giraffe-result-leaf-3.svg", x: 45.2, y: 138.8 },
  { asset: "giraffe-result-leaf-4.svg", x: 74.2, y: 140.8 },
] as const;

type TongueStroke = { root: Point; tip: Point };

export function giraffeTongueStroke(
  strokes: Stroke[],
): TongueStroke | undefined {
  const points = strokes.flat();
  if (points.length < 2) return;
  const distanceToMouth = ({ x, y }: Point) =>
    (x - mouth.x) ** 2 + (y - mouth.y) ** 2;
  const root = points.reduce((nearest, point) =>
    distanceToMouth(point) < distanceToMouth(nearest) ? point : nearest,
  );
  const tip = points.reduce((rightmost, point) =>
    point.x > rightmost.x ? point : rightmost,
  );
  if (Math.hypot(tip.x - root.x, tip.y - root.y) >= 12) return { root, tip };
}

function biteMotion(
  { root, tip }: TongueStroke,
  leaf: (typeof leaves)[number],
  index: number,
) {
  const center = { x: branch.x + leaf.x * 1.36, y: branch.y + leaf.y * 1.26 };
  const dx = tip.x - root.x;
  const dy = tip.y - root.y;
  const lengthSquared = dx * dx + dy * dy;
  const tx = center.x - root.x;
  const ty = center.y - root.y;
  const reach = Math.hypot(tx, ty);
  // Map the drawn root-to-tip vector onto the leaf while retaining the width
  // of the stroke perpendicular to that direction.
  const cross = reach ? (0.9 * Math.sqrt(lengthSquared)) / reach : 0;
  const coefficients = [
    (tx * dx + cross * ty * dy) / lengthSquared,
    (ty * dx - cross * tx * dy) / lengthSquared,
    (tx * dy - cross * ty * dx) / lengthSquared,
    (ty * dy + cross * tx * dx) / lengthSquared,
  ];
  // Keep the same rotation during retraction so the tip and attached leaf
  // move straight back together for the entire carry phase.
  const tucked = 0.1;
  const matrix = (scale: number) =>
    `matrix(${coefficients.map((value) => value * scale).join(", ")}, 0, 0)`;
  return {
    asset: leaf.asset,
    reach: matrix(1),
    pull: matrix(tucked),
    leafStyle: {
      animationDelay: `${firstBiteAt + index * biteDuration}ms`,
      "--leaf-pull-x": `${tx * (tucked - 1)}px`,
      "--leaf-pull-y": `${ty * (tucked - 1)}px`,
      "--leaf-mouth-x": `${mouth.x - center.x}px`,
      "--leaf-mouth-y": `${mouth.y - center.y}px`,
    } as CSSProperties,
  };
}

export function GiraffeLeafBite({
  stroke: { root, tip },
  children,
  otherInk,
  foreground,
}: {
  stroke: TongueStroke;
  children: ReactNode;
  otherInk: ReactNode;
  foreground: ReactNode;
}) {
  const mouthClip = useId();
  const bites = leaves.map((leaf, index) =>
    biteMotion({ root, tip }, leaf, index),
  );
  const tongueStyle = {
    "--giraffe-first-bite": `${firstBiteAt}ms`,
    "--giraffe-bite-duration": `${biteDuration}ms`,
    ...Object.fromEntries(
      bites.flatMap(({ reach, pull }, index) => [
        [`--tongue-reach-${index + 1}`, reach],
        [`--tongue-pull-${index + 1}`, pull],
      ]),
    ),
  } as CSSProperties;
  return (
    <g data-testid="giraffe-leaf-bite" style={tongueStyle}>
      <defs>
        <clipPath id={mouthClip} data-testid="giraffe-tongue-mouth-clip">
          <rect width="600" height={giraffeJawBottom} />
        </clipPath>
      </defs>
      <g className="giraffe-bite-sway">
        {otherInk}
        <g clipPath={`url(#${mouthClip})`}>
          {/* 1:1 local viewport puts the animated origin on the drawn root. */}
          <svg
            x={root.x}
            y={root.y}
            width={600}
            height={600}
            viewBox="0 0 600 600"
            overflow="visible"
            data-testid="giraffe-tongue-root"
          >
            <g className="giraffe-result-tongue">
              <g transform={`translate(${-root.x} ${-root.y})`}>{children}</g>
            </g>
          </svg>
        </g>
      </g>
      <g className="giraffe-result-branch" aria-hidden="true">
        <image
          href={assetPath("illustrations/pdf-design/giraffe-result-branch.svg")}
          {...branch}
          preserveAspectRatio="none"
        />
        {bites.map((bite, index) => (
          <image
            key={bite.asset}
            className="giraffe-result-leaf"
            data-bite={index + 1}
            style={bite.leafStyle}
            href={assetPath(`illustrations/pdf-design/${bite.asset}`)}
            {...branch}
            preserveAspectRatio="none"
          />
        ))}
      </g>
      <g className="giraffe-bite-sway" data-testid="giraffe-bite-body">
        {foreground}
      </g>
    </g>
  );
}

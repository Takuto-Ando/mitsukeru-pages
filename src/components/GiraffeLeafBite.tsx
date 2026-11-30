import type { CSSProperties, ReactNode } from "react";
import { assetPath } from "../content/artwork";
import type { Point, Stroke } from "../types";
import "./giraffe-leaf-bite.css";

// Coordinates within the Figma branch group, mapped to the drawing's scene.
const branch = { x: 440, y: 8, width: 126 * 1.36, height: 205 * 1.26 };
const mouth = { x: 326, y: 305 };
const firstBiteAt = 1650;
const biteDuration = 2250;
const tucked = 0.1;
const leaves = [
  { asset: "giraffe-result-leaf.svg", x: 49.6, y: 184.1, lift: 0 },
  { asset: "giraffe-result-leaf-2.svg", x: 69.1, y: 170.5, lift: 0 },
  { asset: "giraffe-result-leaf-3.svg", x: 45.2, y: 138.8, lift: -29 },
  { asset: "giraffe-result-leaf-4.svg", x: 74.2, y: 140.8, lift: -26 },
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
  // Find an anchor at the mouth and favour points extending away from it.
  // The estimate positions the motion; every original stroke moves intact.
  const reach = (point: Point) =>
    point.x - root.x - Math.abs(point.y - root.y) * 0.42;
  const tip = points.reduce((best, point) =>
    reach(point) > reach(best) ? point : best,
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
  const leafOffsetY = center.y - root.y;
  const ty = leafOffsetY - leaf.lift;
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
  // Head lift and tongue extension retract by the same ratio, so the leaf
  // follows the tip in the fixed branch coordinates.
  const matrix = (scale: number) =>
    `matrix(${coefficients.map((value) => value * scale).join(", ")}, 0, 0)`;
  return {
    asset: leaf.asset,
    lift: leaf.lift,
    reach: matrix(1),
    pull: matrix(tucked),
    leafStyle: {
      animationDelay: `${firstBiteAt + index * biteDuration}ms`,
      "--leaf-pull-x": `${tx * (tucked - 1)}px`,
      "--leaf-pull-y": `${leafOffsetY * (tucked - 1)}px`,
      "--leaf-mouth-x": `${mouth.x - center.x}px`,
      "--leaf-mouth-y": `${mouth.y - center.y}px`,
    } as CSSProperties,
  };
}

export function GiraffeLeafBite({
  stroke: { root, tip },
  children,
}: {
  stroke: TongueStroke;
  children: ReactNode;
}) {
  const bites = leaves.map((leaf, index) =>
    biteMotion({ root, tip }, leaf, index),
  );
  const tongueStyle = {
    "--giraffe-first-bite": `${firstBiteAt}ms`,
    "--giraffe-bite-duration": `${biteDuration}ms`,
    ...Object.fromEntries(
      bites.flatMap(({ reach, pull, lift }, index) => [
        [`--tongue-reach-${index + 1}`, reach],
        [`--tongue-pull-${index + 1}`, pull],
        ...(lift
          ? [
              [`--giraffe-lift-${index + 1}`, `${lift}px`],
              [`--giraffe-tuck-${index + 1}`, `${lift * tucked}px`],
            ]
          : []),
      ]),
    ),
  } as CSSProperties;
  return (
    <g data-testid="giraffe-leaf-bite" style={tongueStyle}>
      <g className="giraffe-bite-sway">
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
        <image
          href={assetPath("illustrations/pdf-design/giraffe-body-motion.svg")}
          width={600}
          height={600}
        />
      </g>
    </g>
  );
}

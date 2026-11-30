import type { CSSProperties, ReactNode } from "react";
import { assetPath } from "../content/artwork";
import type { Point, Stroke } from "../types";
import { tongueBiteTransform } from "./TongueCelebration";

// Coordinates within the Figma branch group, mapped to the drawing's scene.
const branch = { x: 440, y: 8, width: 126 * 1.36, height: 205 * 1.26 };
const mouth = { x: 326, y: 305 };
const leaves = [
  { asset: "giraffe-result-leaf.svg", x: 49.5, y: 184 },
  { asset: "giraffe-result-leaf-2.svg", x: 70, y: 171 },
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

function leafBite({ root, tip }: TongueStroke, leaf: (typeof leaves)[number]) {
  const center = { x: branch.x + leaf.x * 1.36, y: branch.y + leaf.y * 1.26 };
  return {
    asset: leaf.asset,
    reach: tongueBiteTransform(tip, center, 0.9, root),
    curl: tongueBiteTransform(
      tip,
      { x: center.x + 5, y: center.y - 6 },
      0.82,
      root,
    ),
    tuck: tongueBiteTransform(tip, { x: mouth.x + 8, y: mouth.y }, 0.72, root),
    travel: {
      "--leaf-travel-x": `${mouth.x + 8 - center.x}px`,
      "--leaf-travel-y": `${mouth.y - center.y}px`,
    },
  };
}

export function GiraffeLeafBite({
  stroke,
  children,
}: {
  stroke: TongueStroke;
  children: ReactNode;
}) {
  const bites = leaves.map((leaf) => leafBite(stroke, leaf));
  const motionStyle = {
    "--tongue-reach-first": bites[0].reach,
    "--tongue-curl-first": bites[0].curl,
    "--tongue-tuck-first": bites[0].tuck,
    "--tongue-reach-second": bites[1].reach,
    "--tongue-curl-second": bites[1].curl,
    "--tongue-tuck-second": bites[1].tuck,
  } as CSSProperties;

  return (
    <g data-testid="giraffe-leaf-bite" style={motionStyle}>
      <g className="giraffe-result-tongue">{children}</g>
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
            style={bite.travel as CSSProperties}
            href={assetPath(`illustrations/pdf-design/${bite.asset}`)}
            {...branch}
            preserveAspectRatio="none"
          />
        ))}
      </g>
    </g>
  );
}

import { useId, type CSSProperties, type ReactNode } from "react";
import { assetPath } from "../content/artwork";
import type { Point, Stroke } from "../types";
import "./giraffe-leaf-bite.css";

// Coordinates within the Figma branch group, mapped to the drawing's scene.
const branch = { x: 440, y: 8, width: 126 * 1.36, height: 205 * 1.26 };
const mouth = { x: 326, y: 305 };
const jawBottom = 348;
const leaves = [
  { asset: "giraffe-result-leaf.svg", x: 49.5, y: 184 },
  { asset: "giraffe-result-leaf-2.svg", x: 70, y: 171 },
] as const;

type TongueStroke = { root: Point; tip: Point };

export function giraffeTongueStroke(
  strokes: Stroke[],
): TongueStroke | undefined {
  const points = strokes.flat().filter((point) => point.y <= jawBottom);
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

function leafTravel(tip: Point, leaf: (typeof leaves)[number]): CSSProperties {
  const center = { x: branch.x + leaf.x * 1.36, y: branch.y + leaf.y * 1.26 };
  return {
    "--leaf-tip-x": `${tip.x - center.x}px`,
    "--leaf-tip-y": `${tip.y - center.y}px`,
    "--leaf-mouth-x": `${mouth.x - center.x}px`,
    "--leaf-mouth-y": `${mouth.y - center.y}px`,
  } as CSSProperties;
}

export function GiraffeLeafBite({
  stroke: { root, tip },
  children,
}: {
  stroke: TongueStroke;
  children: ReactNode;
}) {
  const mouthClip = useId();
  return (
    <g data-testid="giraffe-leaf-bite">
      <defs>
        <clipPath id={mouthClip} data-testid="giraffe-tongue-mouth-clip">
          <rect width="600" height={jawBottom} />
        </clipPath>
      </defs>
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
      <g className="giraffe-result-branch" aria-hidden="true">
        <image
          href={assetPath("illustrations/pdf-design/giraffe-result-branch.svg")}
          {...branch}
          preserveAspectRatio="none"
        />
        {leaves.map((leaf, index) => (
          <image
            key={leaf.asset}
            className="giraffe-result-leaf"
            data-bite={index === 0 ? 1 : 3}
            style={leafTravel(tip, leaf)}
            href={assetPath(`illustrations/pdf-design/${leaf.asset}`)}
            {...branch}
            preserveAspectRatio="none"
          />
        ))}
      </g>
    </g>
  );
}

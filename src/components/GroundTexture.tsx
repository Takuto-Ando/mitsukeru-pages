import { useId } from "react";
import { assetPath } from "../content/artwork";
import { groundTextureArtwork } from "../content/figmaSketchCards";

// Crop the transparent ground marks out of the full Figma result canvas.
const textureBounds = { x: 47, y: 465, width: 305, height: 71 };

export function GroundTexture({
  x,
  y,
  width,
  height,
  color,
  opacity = 1,
}: {
  x: number;
  y: number;
  width: number;
  height: number;
  color: string;
  opacity?: number;
}) {
  const mask = useId();
  return (
    <svg
      x={x}
      y={y}
      width={width}
      height={height}
      viewBox={Object.values(textureBounds).join(" ")}
      preserveAspectRatio="none"
      overflow="hidden"
      aria-hidden="true"
    >
      <defs>
        <mask
          id={mask}
          {...textureBounds}
          maskUnits="userSpaceOnUse"
          style={{ maskType: "alpha" }}
        >
          <image
            href={assetPath(groundTextureArtwork)}
            width={402}
            height={874}
          />
        </mask>
      </defs>
      <rect
        {...textureBounds}
        fill={color}
        opacity={opacity}
        mask={`url(#${mask})`}
      />
    </svg>
  );
}

import type { ReactNode } from "react";
import type { Point, Stroke } from "../types";
import { assetPath } from "../content/artwork";
import { figmaDrawingCard, savannaSketchAssets } from "../content/sketchPresentation";

export function Layer({ asset, name, className, bleed = false }: {
  asset: string;
  name: string;
  className?: string;
  bleed?: boolean;
}) {
  return (
    <image
      href={assetPath(`${savannaSketchAssets}${asset}-${name}.svg`)}
      width={402}
      height={874}
      preserveAspectRatio="none"
      className={className}
      transform={bleed
        ? "translate(199.3 363.3) scale(1.024 1.021) translate(-199.3 -363.3)"
        : undefined}
    />
  );
}

export function Pivot({ x, y, className, children }: {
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

export function PositionedInk({ from, to, scale, children }: {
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

export function inFigma({ x, y }: Point, drawingHeight: number) {
  return {
    x: figmaDrawingCard.x + x * figmaDrawingCard.width / 600,
    y: figmaDrawingCard.y + y * figmaDrawingCard.height / drawingHeight,
  };
}

export type MotionProps = {
  asset: string;
  ink: ReactNode;
  strokes: Stroke[];
  drawingHeight: number;
};

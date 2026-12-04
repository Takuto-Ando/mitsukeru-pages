import { useId } from "react";
import { porcupineInkClip } from "../content/porcupineInk";
import { porcupineQuillPlacements } from "../content/porcupineQuillArt";
import { figmaDrawingCard } from "../content/sketchPresentation";
import { GroundTexture } from "./GroundTexture";
import { Layer, type MotionProps } from "./savannaMotionParts";
import "./porcupine-quill-motion.css";

export function PorcupineQuillMotion({
  asset,
  ink,
  strokes,
  drawingHeight,
}: MotionProps) {
  const id = useId();
  const drawing = figmaDrawingCard;
  const scaleX = drawing.width / 600;
  const scaleY = drawing.height / drawingHeight;
  const hasInk = strokes.some((stroke) => stroke.length > 0);

  return (
    <>
      <Layer asset={asset} name="sky" className="porcupine-quill-sky" />
      <Layer asset={asset} name="ground" />
      <GroundTexture x={46} y={465} width={307} height={72} color="#87704b" />
      <Layer asset={asset} name="body" />
      <defs>
        <g id={`${id}-ink`}>{ink}</g>
        {porcupineInkClip.map(({ path, transform: [a, b, c, d, x, y] }, index) => {
          const quill = `${id}-quill-${index}`;
          const transform = [
            a * scaleX,
            b * scaleY,
            c * scaleX,
            d * scaleY,
            drawing.x + x * scaleX,
            drawing.y + y * scaleY,
          ];
          const shape = <path d={path} transform={`matrix(${transform.join(" ")})`} />;
          return (
            <g key={quill}>
              <clipPath id={`${quill}-clip`}>{shape}</clipPath>
              <g id={quill}>
                <g fill="#E9DECA">{shape}</g>
                <use href={`#${id}-ink`} clipPath={`url(#${quill}-clip)`} />
              </g>
            </g>
          );
        })}
      </defs>
      {hasInk && porcupineQuillPlacements.map(([source, x, y, angle, transform], index) => (
        <g key={index} transform={`translate(${x} ${y}) rotate(${angle})`}>
          <g
            className="porcupine-quill-grow"
            style={{ animationDelay: `${600 + index * 95}ms` }}
          >
            <use
              href={`#${id}-quill-${source}`}
              transform={`matrix(${transform.join(" ")})`}
            />
          </g>
        </g>
      ))}
    </>
  );
}

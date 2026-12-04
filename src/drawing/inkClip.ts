import type { Scene } from "../content/scenes";
import type { Point } from "../types";

const diagonal = Math.SQRT1_2;
const directions = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
  [diagonal, diagonal],
  [-diagonal, diagonal],
  [diagonal, -diagonal],
  [-diagonal, -diagonal],
] as const;

export function drawingInkClip(scene: Scene) {
  if (!scene.inkClip) return;
  const path = new Path2D();
  for (const part of scene.inkClip) {
    path.addPath(new Path2D(part.path), new DOMMatrix([...part.transform]));
  }
  return path;
}

export function drawingInkPosition(
  context: CanvasRenderingContext2D,
  path: Path2D,
  position: Point,
  tolerance: number,
): Point | undefined {
  context.save();
  context.resetTransform();
  try {
    if (context.isPointInPath(path, position.x, position.y)) return position;
    if (!tolerance) return;
    context.lineWidth = tolerance * 2;
    context.lineJoin = "round";
    if (!context.isPointInStroke(path, position.x, position.y)) return;

    // Move near-edge input inside the cream shape, so the saved mark will
    // also be visible through the same clip in the painting and replay.
    for (let radius = 2; radius <= tolerance; radius += 2) {
      for (const [dx, dy] of directions) {
        const x = position.x + radius * dx;
        const y = position.y + radius * dy;
        if (context.isPointInPath(path, x, y)) return { x, y };
      }
    }
  } finally {
    context.restore();
  }
}

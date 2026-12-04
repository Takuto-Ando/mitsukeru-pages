import type { Scene } from "../content/scenes";

export function drawingInkClip(scene: Scene) {
  if (!scene.inkClip) return;
  const path = new Path2D();
  for (const part of scene.inkClip) {
    path.addPath(new Path2D(part.path), new DOMMatrix([...part.transform]));
  }
  return path;
}

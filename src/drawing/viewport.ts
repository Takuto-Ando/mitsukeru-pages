import { sketchPresentationFor } from "../content/sketchPresentation";
import type { Scene } from "../content/scenes";

export type SceneViewport = {
  x: number;
  y: number;
  width: number;
  height: number;
  aspectRatio: string;
};

export function designCardViewport(scene: Scene): SceneViewport | undefined {
  return sketchPresentationFor(scene)?.viewport;
}

export function resultCardViewport(scene: Scene): SceneViewport | undefined {
  return (
    sketchPresentationFor(scene)?.resultViewport ?? designCardViewport(scene)
  );
}

export function albumSketchViewport(scene: Scene, saved?: SceneViewport) {
  const view =
    saved ??
    (scene.id !== "giraffe-horns" ? designCardViewport(scene) : undefined);
  if (!view) return undefined;
  const sceneHeight = scene.frameHeight || 400;
  const width = Math.min(view.width, 600);
  const height = Math.min(view.height, sceneHeight);
  // The tongue artwork starts inside its old SVG mask.
  const x =
    scene.id === "giraffe"
      ? view.x
      : Math.max(0, Math.min(view.x, 600 - width));
  const y = Math.max(0, Math.min(view.y, sceneHeight - height));
  return { ...view, x, y, width, height };
}

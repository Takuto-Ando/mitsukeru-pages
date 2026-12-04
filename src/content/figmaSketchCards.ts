import type { CSSProperties } from "react";
import { assetPath } from "./artwork";
import { figmaSketchAssets, savannaSketchAssets } from "./sketchPresentation";
import { savannaSketches } from "./savannaSketches";

// Positions from the exported 402 × 874 Figma result frames. These are
// independent of the logical drawing coordinate system used by saved strokes.
const card = { x: 28, y: 170 };
const giraffeStage = [47.1593, 188.069, 307.118, 347.571, 13.929] as const;
export const groundTextureArtwork = `${savannaSketchAssets}hippo-tail-ground.svg`;

type FigmaSketchCard = {
  asset: string;
  stage: readonly [
    x: number,
    y: number,
    width: number,
    height: number,
    radius: number,
  ];
  title?: string;
  background?: string;
};

const designs: Partial<Record<string, FigmaSketchCard>> = {
  giraffe: {
    asset: "giraffe-tongue",
    stage: giraffeStage,
    background: "linear-gradient(#efe5d1, #ebca8d)",
  },
  "giraffe-horns": {
    asset: "giraffe-horns",
    stage: giraffeStage,
    background: "linear-gradient(#eccf98, #efe4d0)",
  },
  "giraffe-hoof": {
    asset: "giraffe-hoof",
    stage: [47, 188, 307.497, 348, 13.9463],
    background: "linear-gradient(#eccc91 -18.8%, #f1e8d9 42.4%)",
  },
  "kyoto-p-chilensis": {
    asset: "flamingo",
    stage: [47.1598, 188.069, 307.118, 347.571, 13.929],
    background: "linear-gradient(#f4e1df, #fff6f6)",
  },
  "kyoto-n-meleagris": {
    asset: "guineafowl",
    stage: [46, 190, 306, 346, 13.8164],
    title: "ホロホロチョウの模様",
    background: "#d4e6d6",
  },
  "kyoto-g-eremita": {
    asset: "ibis",
    stage: [47.1593, 188.069, 307.118, 347.571, 13.929],
    background: "linear-gradient(#bce6fe, #ecf6fc)",
  },
};

const motionArt: Partial<Record<string, readonly string[]>> = {
  giraffe: [
    "giraffe-body-motion",
    "giraffe-result-branch",
    "giraffe-result-leaf",
    "giraffe-result-leaf-2",
    "giraffe-result-leaf-3",
    "giraffe-result-leaf-4",
  ].map((name) => `illustrations/pdf-design/${name}.svg`),
  "giraffe-horns": ["illustrations/pdf-design/giraffe-horns-result.svg"],
  "giraffe-hoof": ["giraffe-hoof-left", "giraffe-hoof-right"].map(figmaArt),
  "kyoto-p-chilensis": ["flamingo-dive", "flamingo-shrimp"].map(figmaArt),
  "kyoto-n-meleagris": [
    "guineafowl-floor",
    "guineafowl-light",
    "guineafowl-feet",
    "guineafowl-result",
  ].map(figmaArt),
  "kyoto-g-eremita": ["ibis-result-bird", "ibis-worm"].map(
    figmaArt,
  ),
};

for (const [id, sketch] of Object.entries(savannaSketches)) {
  designs[id] = { asset: sketch.asset, stage: [47, 190.88, 304.63, 344.76, 13.8164] };
  const layers = id === "meerkat-tail" ? [...sketch.layers, "draw"] : sketch.layers;
  motionArt[id] = layers.map(
    (layer) => `${savannaSketchAssets}${sketch.asset}-${layer}.svg`,
  );
}

for (const id of [
  "giraffe-hoof",
  "hippo-teeth",
  "kyoto-g-eremita",
  "kyoto-h-cristata",
  "kyoto-n-meleagris",
  "meerkat-tail",
]) {
  motionArt[id] = [...(motionArt[id] ?? []), groundTextureArtwork];
}

const decodedArt = new Map<string, Promise<boolean>>();

function figmaArt(name: string) {
  return `${figmaSketchAssets}${name}.svg`;
}

export async function prepareFigmaSketchCard(taskId: string) {
  const paths = motionArt[taskId];
  if (!paths) return true;
  const decoded = await Promise.all(
    paths.map((path) => {
      const url = assetPath(path);
      const pending = decodedArt.get(url);
      if (pending) return pending;

      const image = new Image();
      image.src = url;
      const loading = image.decode().then(
        () => true,
        () => {
          decodedArt.delete(url);
          return false;
        },
      );
      decodedArt.set(url, loading);
      return loading;
    }),
  );
  return decoded.every(Boolean);
}

export function figmaSketchCard(taskId: string | undefined) {
  return taskId ? designs[taskId] : undefined;
}

export function figmaSketchCardStyle(design: FigmaSketchCard | undefined) {
  if (!design) return;
  const [x, y, w, h, radius] = design.stage;
  return {
    "--stage-x": x - card.x,
    "--stage-y": y - card.y,
    "--stage-w": w,
    "--stage-h": h,
    "--stage-radius": radius,
  } as CSSProperties;
}

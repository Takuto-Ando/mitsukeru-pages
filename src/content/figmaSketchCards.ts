import type { CSSProperties } from "react";
import { assetPath } from "./artwork";
import { figmaSketchAssets } from "./sketchPresentation";

// Positions from the exported 402 × 874 Figma result frames. These are
// independent of the logical drawing coordinate system used by saved strokes.
const card = { x: 28, y: 170 };
const giraffeStage = [47.1593, 188.069, 307.118, 347.571, 13.929] as const;
const giraffeDifficulty = [199.128, 557, 153.059, 32.931] as const;

type FigmaSketchCard = {
  asset: string;
  stage: readonly [
    x: number,
    y: number,
    width: number,
    height: number,
    radius: number,
  ];
  headline: readonly [x: number, y: number, width: number, height: number];
  difficulty: readonly [x: number, y: number, width: number, height: number];
  title?: string;
};

const designs: Partial<Record<string, FigmaSketchCard>> = {
  giraffe: {
    asset: "giraffe-tongue",
    stage: giraffeStage,
    headline: [49.1, 571, 118.7, 21.7],
    difficulty: giraffeDifficulty,
  },
  "giraffe-horns": {
    asset: "giraffe-horns",
    stage: giraffeStage,
    headline: [51.1, 572, 135.1, 21.7],
    difficulty: giraffeDifficulty,
  },
  "giraffe-hoof": {
    asset: "giraffe-hoof",
    stage: [47, 188, 307.497, 348, 13.9463],
    headline: [50, 562.2, 138.6, 22.6],
    difficulty: giraffeDifficulty,
  },
  "kyoto-p-chilensis": {
    asset: "flamingo",
    stage: [47.1598, 188.069, 307.118, 347.571, 13.929],
    headline: [47, 561.8, 148.8, 23.2],
    difficulty: [215, 558, 138.888, 29.882],
  },
  "kyoto-n-meleagris": {
    asset: "guineafowl",
    stage: [46, 190, 306, 346, 13.8164],
    headline: [47.6, 563.3, 170.4, 18.5],
    difficulty: [227, 560, 125.003, 26.893],
    title: "ホロホロチョウの模様",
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
};

const decodedArt = new Map<string, Promise<boolean>>();

function figmaArt(name: string) {
  return `${figmaSketchAssets}${name}.svg`;
}

export async function prepareFigmaSketchCard(taskId: string) {
  const design = figmaSketchCard(taskId);
  if (!design) return true;
  const paths = [
    figmaArt(`${design.asset}-card-title`),
    ...(motionArt[taskId] ?? []),
  ];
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

export function figmaSketchHeading(design: FigmaSketchCard) {
  const [x, y, width, height] = design.headline;
  const [pillX, pillY, pillWidth, pillHeight] = design.difficulty;
  return {
    artwork: figmaSketchAssets + design.asset + "-card-title.svg",
    width,
    height,
    style: {
      "--headline-x": x - card.x,
      "--headline-y": y - card.y,
      "--headline-w": width,
      "--badge-x": pillX - card.x,
      "--badge-y": pillY - card.y,
      "--badge-w": pillWidth,
      "--badge-h": pillHeight,
    } as CSSProperties,
  };
}

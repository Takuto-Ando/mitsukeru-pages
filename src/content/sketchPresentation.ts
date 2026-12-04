import { kyotoDrafts } from "./kyotoCatalog";
import type { Point } from "../types";
import type { Artwork } from "./artwork";
import type { CelebrationKind } from "./celebrations";
import type { SceneViewport } from "../drawing/viewport";
import type { Scene } from "./scenes";
import { savannaSketches } from "./savannaSketches";
import { porcupineInkClip } from "./porcupineInk";

export type PenColors = readonly [primary: string, secondary: string];

export type AnimalResultMotion =
  "hoof-run" | "flamingo-feed" | "guineafowl-hide" | "ibis-dig" | "savanna";

type SketchPresentation = {
  viewport?: SceneViewport;
  resultViewport?: SceneViewport;
  hintArtwork?: string;
  penWood?: string;
  penShadow?: readonly [primary: number, secondary?: number];
  hintPenShadow?: readonly [primary: number, secondary?: number];
  inkLayer?: "behind" | "above";
  motion?: { kind: CelebrationKind | "tongue"; origin?: Point };
  resultMotion?: AnimalResultMotion;
  prompt?: { text: string; lettering?: string };
};

type SketchDesign = SketchPresentation & {
  artwork: Artwork;
  geometry?: Partial<
    Pick<
      Scene,
      "frameHeight" | "regions" | "maskHoles" | "answerAsset" | "answerPath" | "inkClip"
    >
  >;
};

const giraffeBase = "illustrations/pdf-design/giraffe";
const giraffeHornsResult = giraffeBase + "-horns-result.svg";
const giraffeHornsHint = giraffeBase + "-horns-hint.svg";
export const figmaSketchAssets = "illustrations/figma-sketch/";
export const figmaDrawingCard = {
  x: 13.09,
  y: 162.55,
  width: 375.96,
  height: 425.48,
};
const figmaViewport = {
  x: 0,
  y: 0,
  width: 600,
  height: 600,
  aspectRatio: "375.96 / 425.48",
};
export const ibisBeakGuide = [188, 294, 175, 263] as const;

function figmaPart(
  asset: string,
  alt: string,
  prompt: string,
  inkLayer: "behind" | "above",
  resultMotion: AnimalResultMotion,
  [x, y, width, height]: readonly [number, number, number, number],
): SketchDesign {
  const drawing = figmaSketchAssets + asset + "-draw.svg";
  const reference = figmaSketchAssets + asset + "-example.svg";
  return {
    viewport: figmaViewport,
    resultViewport: figmaViewport,
    resultMotion,
    inkLayer,
    hintArtwork: figmaSketchAssets + asset + "-guide.svg",
    prompt: { text: prompt },
    artwork: {
      status: "draft",
      alt,
      incomplete: drawing,
      completedBase: drawing,
      reference,
      answer: reference,
      explanation: reference,
      blankFill: "transparent",
      maskInApp: true,
      credit: "提供されたFigmaの課題用イラスト",
    },
    geometry: {
      frameHeight: figmaViewport.height,
      regions: [
        {
          x: (x - figmaDrawingCard.x) / figmaDrawingCard.width,
          y: (y - figmaDrawingCard.y) / figmaDrawingCard.height,
          width: width / figmaDrawingCard.width,
          height: height / figmaDrawingCard.height,
        },
      ],
      maskHoles: undefined,
      answerAsset: reference,
      answerPath: undefined,
    },
  };
}

const designs: Record<string, SketchDesign> = {
  giraffe: {
    inkLayer: "behind",
    artwork: {
      status: "draft",
      alt: "キリンの舌",
      incomplete: giraffeBase + ".svg",
      completedBase: giraffeBase + ".svg",
      reference: giraffeBase + "-complete.svg",
      answer: giraffeBase + "-complete.svg",
      explanation: giraffeBase + "-complete.svg",
      blankFill: "transparent",
      maskInApp: true,
      credit: "提供されたデザインPDFの28・30ページのイラスト",
    },
    geometry: { answerAsset: giraffeBase + "-complete.svg" },
    // Position from the 402px design export in the existing 600px scene.
    viewport: {
      // Begin just inside the baked SVG mask so its antialiasing cannot
      // leave a white seam along the left edge.
      x: 326 + (13.09 - 180) * 1.36 + 1,
      y: 305 + (162.55 - 403) * 1.26,
      width: 375.96 * 1.36 - 1,
      height: 425.48 * 1.26,
      aspectRatio: "375.96 / 425.48",
    },
    motion: { kind: "tongue", origin: { x: 326, y: 305 } },
    prompt: {
      text: "舌をよく観察してみて！",
      lettering: "illustrations/pdf-design/drawing-prompt-giraffe.svg",
    },
  },
  "giraffe-hoof": figmaPart(
    "giraffe-hoof",
    "キリンの足先",
    "足先をよく観察してみて！",
    "behind",
    "hoof-run",
    [69, 415, 259, 111],
  ),
  "kyoto-p-chilensis": {
    ...figmaPart(
      "flamingo",
      "フラミンゴの嘴",
      "嘴をよく観察してみて！",
      "behind",
      "flamingo-feed",
      [230, 280, 125, 211],
    ),
    penWood: "#ffdab9",
    penShadow: [0.19], // Figma 610:5307 and 610:4341
  },
  "kyoto-n-meleagris": {
    ...figmaPart(
      "guineafowl",
      "ホロホロチョウの模様",
      "体をよく観察してみて！",
      "above",
      "guineafowl-hide",
      [85, 305, 286, 202],
    ),
    penShadow: [0.19, 0.19], // Figma 610:5462 and 610:5453
    hintPenShadow: [0.25, 0.19], // Figma 610:4584 and 610:4575
  },
  "kyoto-g-eremita": {
    ...figmaPart(
      "ibis",
      "ホオアカトキの嘴",
      "嘴をよく観察してみて！",
      "behind",
      "ibis-dig",
      ibisBeakGuide,
    ),
    penWood: "#ffdab9",
  },
  "giraffe-horns": {
    inkLayer: "above",
    motion: { kind: "charge" },
    hintArtwork: giraffeHornsHint,
    geometry: { answerAsset: giraffeHornsHint },
    artwork: {
      status: "draft",
      alt: "頭の角",
      incomplete: "illustrations/whole/giraffe-horns.svg",
      completedBase: giraffeHornsResult,
      answer: giraffeHornsHint,
      explanation: giraffeHornsResult,
      blankFill: "transparent",
      maskInApp: true,
      credit: "提供されたFigmaのキリンのツノ課題",
    },
    // Figma result card mapped to the same head coordinates as the drawing canvas.
    resultViewport: {
      x: 90,
      y: 50.5,
      width: 251.55,
      height: 285.1,
      aspectRatio: "251.55 / 285.1",
    },
    // The 402px design export placed with translate(115.5 -11) scale(0.5):
    // the head sits under the horn region, and the card shows the head close-up.
    viewport: {
      x: 115.5 + 0.5 * 13.09,
      y: -11 + 0.5 * 83.5542,
      width: 0.5 * 375.96,
      height: 0.5 * 425.48,
      aspectRatio: "375.96 / 425.48",
    },
  },
};

export const savannaSketchAssets = `${figmaSketchAssets}savanna/`;

for (const [id, sketch] of Object.entries(savannaSketches)) {
  const base = figmaPart(
    sketch.asset,
    `${sketch.animal}の${sketch.part}`,
    sketch.prompt,
    sketch.inkLayer,
    "savanna",
    sketch.region,
  );
  const asset = savannaSketchAssets + sketch.asset;
  const drawing = asset + "-draw.svg";
  const reference = asset + "-example.svg";
  designs[id] = {
    ...base,
    hintArtwork: asset + "-guide.svg",
    penWood: "#ffdab9",
    penShadow: sketch.shadow,
    artwork: {
      ...base.artwork,
      incomplete: drawing,
      completedBase: drawing,
      foreground: id === "meerkat" ? asset + "-foreground.svg" : undefined,
      reference,
      explanation: reference,
      answer: reference,
    },
    geometry: {
      ...base.geometry,
      answerAsset: reference,
      inkClip: id === "kyoto-h-cristata" ? porcupineInkClip : undefined,
    },
  };
}

const neutral: PenColors = ["#494144", "#8d7766"];
const colors: Record<string, PenColors> = {
  giraffe: ["#6b5c7a", "#977baf"],
  goat: ["#39313b", "#886749"],
  sheep: ["#40313a", "#8a735a"],
  mandrill: ["#a94443", "#496e96"],
  gibbon: ["#504239", "#aa7f56"],
  lemur: ["#363840", "#78666c"],
  elephant: ["#5b646c", "#89818d"],
  capuchin: ["#544231", "#826447"],
  macaque: ["#a65c57", "#744f48"],
  badger: ["#423d36", "#7f6c56"],
  zebra: ["#34343c", "#63656b"],
  hippo: ["#73555d", "#a87a7e"],
  fennec: ["#945a36", "#c68b51"],
  gorilla: ["#433c41", "#69606b"],
  donkey: ["#635044", "#917660"],
  meerkat: ["#654731", "#a17b53"],
  deer: ["#89583b", "#c0976e"],
  bear: ["#383032", "#a78d67"],
  "bush-dog": ["#765044", "#a96e4d"],
  horse: ["#80543d", "#b18560"],
  hyrax: ["#735b48", "#a98764"],
  tapir: ["#554d51", "#86777c"],
};

// Some tasks share a group's palette but use their own figma pen colors.
const taskColors: Record<string, PenColors> = {
  "giraffe-hoof": ["#a97d4f", "#6a4c39"],
  "kyoto-p-chilensis": ["#f8ebdc", "#504944"],
  "kyoto-n-meleagris": ["#fffaf0", "#dde7f6"],
  "kyoto-g-eremita": ["#c3524e", "#7e3b38"],
  "giraffe-horns": ["#ad8253", "#936539"],
};

const draftColors = new Map(
  kyotoDrafts.map(({ groupId, draft }) => [groupId, draft.color]),
);

export function penColorsFor(groupId: string, taskId?: string): PenColors {
  const savanna = taskId && savannaSketches[taskId];
  if (savanna) return savanna.pens;
  if (taskId && taskColors[taskId]) return taskColors[taskId];
  const draft = draftColors.get(groupId);
  return colors[groupId] ?? (draft ? [draft, neutral[0]] : neutral);
}

export function applySketchDesign(taskId: string, scene: Scene): Scene {
  const design = designs[taskId];
  if (!design) return scene;
  return { ...scene, ...design.geometry, artworkOverride: design.artwork };
}

export function sketchPresentationFor(
  scene: Scene,
): SketchPresentation | undefined {
  const design = designs[scene.id];
  return design &&
    scene.artworkOverride?.incomplete === design.artwork.incomplete
    ? design
    : undefined;
}

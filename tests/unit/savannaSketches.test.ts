import { existsSync, readFileSync } from "node:fs";
import { expect, test } from "vitest";
import { zooAreas } from "../../src/content/zooAreas";
import { figmaSketchCard } from "../../src/content/figmaSketchCards";
import { savannaSketches } from "../../src/content/savannaSketches";
import { sketchPresentationFor } from "../../src/content/sketchPresentation";
import { observationTaskFor } from "../../src/replica/preferences";
import { inSavanna, savannaStudyActive } from "../../src/replica/savannaStudy";

test("草原8種の全難易度から原画のある課題を選べる", () => {
  const savanna = zooAreas.find(({ id }) => id === "savanna")!;
  expect(savanna.animalIds).toHaveLength(8);
  for (const group of savanna.animalIds) {
    for (const difficulty of [1, 2, 3] as const) {
      const task = observationTaskFor(group, difficulty);
      expect(figmaSketchCard(task?.id), `${group} / ${difficulty}`).toBeDefined();
    }
  }
  const levels = {
    meerkat: ["meerkat", "meerkat-claws", "meerkat-tail"],
    fennec: ["fennec-ears", "fennec-tail", "fennec-tail"],
    hippo: ["hippo-tail", "hippo-teeth", "hippo-teeth"],
    "kyoto-h-cristata": Array(3).fill("kyoto-h-cristata"),
  };
  for (const [group, ids] of Object.entries(levels)) {
    expect([1, 2, 3].map((difficulty) => observationTaskFor(
      group, difficulty as 1 | 2 | 3,
    )?.id)).toEqual(ids);
  }
});

test("完成モーションにはガイドを入れず、原本SVGと寸法を保持する", () => {
  const assets = "public/illustrations/figma-sketch/savanna/";
  for (const sketch of Object.values(savannaSketches)) {
    const task = observationTaskFor(sketch.group, sketch.difficulty)!;
    const design = sketchPresentationFor(task.scene)!;
    expect(design.inkLayer).toBe(sketch.inkLayer);
    expect(design.resultMotion).toBe("savanna");
    expect(existsSync(`public/${design.hintArtwork}`)).toBe(true);
    for (const layer of sketch.layers) {
      const svg = readFileSync(`${assets}${sketch.asset}-${layer}.svg`, "utf8");
      expect(svg).toContain("Figma source:");
      expect(svg).toContain('viewBox="0 0 402 874"');
      expect(svg).not.toMatch(/stroke="#D6D6D6"|stroke-dasharray/);
    }
  }
});

test("検証の制限は日本時間の日曜0時に解除する", () => {
  expect(savannaStudyActive(Date.parse("2026-12-03T23:59:59+09:00"))).toBe(false);
  expect(savannaStudyActive(Date.parse("2026-12-04T00:00:00+09:00"))).toBe(true);
  expect(savannaStudyActive(Date.parse("2026-12-05T23:59:59.999+09:00"))).toBe(true);
  expect(savannaStudyActive(Date.parse("2026-12-06T00:00:00+09:00"))).toBe(false);
  expect(inSavanna("kyoto-h-cristata")).toBe(true);
  expect(inSavanna("elephant")).toBe(false);
});

import { test, expect } from "vitest";
import { existsSync } from "node:fs";
import { artwork } from "../../src/content/artwork";
import { tasks } from "../../src/content/tasks";
import { scenes } from "../../src/content/scenes";
test("全課題の素材スロットがあり、未提供を完成扱いしない", () => {
  expect(tasks.every((task) => task.scene.artworkOverride || artwork[task.id])).toBe(true);
  expect(Object.keys(scenes).every((id) => artwork[id])).toBe(true);
  for (const a of tasks.map((task) => task.scene.artworkOverride ?? artwork[task.id])) {
    expect(a.alt.length).toBeGreaterThan(0);
    if (a.status === "reviewed") {
      expect(
        a.incomplete && a.completedBase && a.answer && a.reviewedBy,
      ).toBeTruthy();
    }
    for (const path of [
      a.incomplete,
      a.foreground,
      a.completedBase,
      a.answer,
      a.explanation,
    ].filter(Boolean))
      expect(existsSync("public/" + path)).toBe(true);
  }
});
test("全動物の配置テンプレートが個別に存在する", () => {
  for (const id of Object.keys(scenes))
    expect(existsSync(`docs/asset-templates/${id}.svg`)).toBe(true);
});

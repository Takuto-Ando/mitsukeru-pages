import { expect, test, useTestCamera, type Page } from "./fixtures";
import { savannaSketches } from "../../src/content/savannaSketches";
import { taskById } from "../../src/content/tasks";

const button = (page: Page, name: string) =>
  page.getByRole("button", { name, exact: true });
const duringStudy = new Date("2026-12-04T12:00:00+09:00");
const unlocked = new Date("2026-12-06T00:00:00+09:00");
const porcupine = "kyoto-h-cristata";

for (const [id, sketch] of Object.entries(savannaSketches)) {
  test(`${sketch.animal}の${sketch.part}を撮影から描き、完成とアルバムで再生する`, async ({ page }, testInfo) => {
    await page.clock.setFixedTime(duringStudy);
    await useTestCamera(page, true);
    await page.addInitScript((difficulty) => {
      localStorage.setItem("zooketch-observation-preferences-v1", JSON.stringify({ difficulty }));
    }, sketch.difficulty);
    await page.goto("./");
    await button(page, "つづきから").click();
    await button(page, "シャッター").click();
    await button(page, "修正").click();
    await button(page, id === porcupine ? "タテガミヤマアラシ" : sketch.animal).click();
    await button(page, "描いてもらう").click();
    const canvas = page.getByTestId("canvas");
    await expect(canvas).toBeVisible({ timeout: 12_000 });
    const stage = page.getByTestId("full-animal-stage");
    const drawingLayer = sketch.inkLayer === "behind"
      ? ".drawing-foreground image"
      : ".eye-template:not(.drawing-foreground) image";
    await expect(stage.locator(drawingLayer))
      .toHaveAttribute("href", new RegExp(`${sketch.asset}-draw\\.svg$`));
    await expect(stage.locator(".drawing-foreground")).toHaveCount(
      sketch.inkLayer === "behind" || id === "meerkat" ? 1 : 0,
    );
    if (id === "meerkat") {
      await expect(stage.locator(".drawing-foreground image"))
        .toHaveAttribute("href", /meerkat-eyes-foreground\.svg$/);
    }
    await expect(button(page, "ペン").locator("path").first()).toHaveAttribute(
      "fill", sketch.pens[0],
    );
    await button(page, "ヒントを見る").click();
    await expect(stage.getByTestId("drawing-target").locator("image"))
      .toHaveAttribute("href", new RegExp(`${sketch.asset}-guide\\.svg$`));
    const box = (await canvas.boundingBox())!;
    const done = button(page, "できた！");
    const clips = taskById[id].scene.inkClip;
    if (id === porcupine) {
      for (let i = 0; i < 3; i++)
        await page.mouse.click(box.x + box.width * .14, box.y + box.height * .22);
      await expect(done).toBeDisabled();
    }
    const region = taskById[id].scene.regions[0];
    const strokes = clips
      ? await canvas.evaluate((_, clip) => {
          const ctx = document.createElement("canvas").getContext("2d")!;
          const path = new Path2D();
          clip!.forEach((part) => path.addPath(
            new Path2D(part.path), new DOMMatrix([...part.transform]),
          ));
          const found: number[][][] = [];
          for (let y = 300; y > 175 && found.length < 3; y -= 12) {
            for (let x = 180; x < 490; x += 4) {
              if (ctx.isPointInPath(path, x, y) && ctx.isPointInPath(path, x + 10, y - 12)) {
                found.push([[x / 600, y / 600], [(x + 10) / 600, (y - 12) / 600]]);
                break;
              }
            }
          }
          return found;
        }, clips)
      : [0.3, 0.5, 0.69].map((factor) => [
          [region.x + region.width * factor, region.y + region.height * 0.4],
          [region.x + region.width * (factor + 0.03), region.y + region.height * 0.62],
        ]);
    expect(strokes).toHaveLength(3);
    for (const [[x1, y1], [x2, y2]] of strokes) {
      await page.mouse.move(box.x + x1 * box.width, box.y + y1 * box.height);
      await page.mouse.down();
      await page.mouse.move(box.x + x2 * box.width, box.y + y2 * box.height, { steps: 4 });
      await page.mouse.up();
    }
    await expect(done).toBeEnabled();
    await done.click();
    const result = page.locator(".design3-result");
    const animation = result.locator(`[data-savanna-motion="${sketch.asset}"]`);
    await expect(animation).toBeVisible();
    await expect(result.locator(".comparison-overlay")).not.toHaveAttribute("data-wait-for-art");
    await expect(result.getByRole("heading", { name: `${sketch.animal}の${sketch.part}` })).toBeVisible();
    await page.emulateMedia({ reducedMotion: "no-preference" });
    for (const time of [0, 2400, 5250]) {
      await animation.evaluate(async (element, ms) => {
        const items = element.getAnimations({ subtree: true });
        for (const item of items) item.pause();
        await Promise.all(items.map((item) => item.ready));
        for (const item of items) item.currentTime = ms;
      }, time);
      await result.locator(".comparison-stage").screenshot({
        path: testInfo.outputPath(`${sketch.asset}-${time}.png`),
      });
    }
    await button(page, "スケッチの動きをもう一度見る").click();
    await expect(animation.locator(".replay-line")).toHaveCount(0);
    await button(page, "写真を撮る").click();
    await button(page, "アルバム").click();
    await button(page, "アフリカの草原").click();
    await button(page, `${id === porcupine ? "タテガミヤマアラシ" : sketch.animal}のスケッチを見る`).click();
    await expect(page.getByRole("dialog").locator(`[data-savanna-motion="${sketch.asset}"]`)).toBeVisible();
  });
}

test("すべての動物の個別ロックを、日曜0時に開いた画面のまま解除する", async ({ page }) => {
  await page.clock.install({ time: duringStudy });
  await useTestCamera(page, true);
  await page.goto("./");
  await button(page, "つづきから").click();
  await button(page, "アルバム").click();
  const cats = button(page, "ネコのこみち");
  await expect(cats).toBeDisabled();
  await expect(cats.locator(".album-study-lock")).toBeVisible();
  await expect(button(page, "アフリカの草原")).toBeEnabled();
  await button(page, "すべての動物").click();
  await expect(page.locator('[data-study-locked="true"] .album-study-lock')).toHaveCount(22);
  await page.clock.setSystemTime(unlocked);
  await page.evaluate(() => window.dispatchEvent(new Event("pageshow")));
  await expect(page.locator('[data-study-locked="true"]')).toHaveCount(0);
});

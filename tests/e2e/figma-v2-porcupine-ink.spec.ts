import { expect, test, useTestCamera } from "./fixtures";
import { porcupineInkClip } from "../../src/content/porcupineInk";

test("ヤマアラシは針の近くから描け、クリーム地と描いた模様が一緒に伸びる", async ({ page }, testInfo) => {
  await useTestCamera(page, true);
  await page.goto("./");
  const button = (name: string) => page.getByRole("button", { name, exact: true });
  for (const name of ["つづきから", "シャッター", "修正", "タテガミヤマアラシ", "描いてもらう"])
    await button(name).click();
  const canvas = page.getByTestId("canvas");
  const box = (await canvas.boundingBox())!;
  const nearEachQuill = await canvas.evaluate((_, clips) => {
    const context = document.createElement("canvas").getContext("2d")!;
    const outline = new Path2D();
    const parts = clips.map(({ path, transform }) => {
      const part = new Path2D();
      part.addPath(new Path2D(path), new DOMMatrix([...transform]));
      outline.addPath(part);
      return part;
    });
    return parts.map((part) => {
      for (let y = 180; y < 515; y += 4) {
        for (let x = 115; x < 550; x += 3) {
          if (
            !context.isPointInPath(outline, x, y) &&
            context.isPointInPath(part, x - 7, y) &&
            context.isPointInPath(part, x - 9, y)
          ) {
            return [x, y] as const;
          }
        }
      }
      throw new Error("Could not find a point just outside the authored quill");
    });
  }, porcupineInkClip);

  const tap = (x: number, y: number) =>
    page.mouse.click(box.x + x / 600 * box.width, box.y + y / 600 * box.height);
  for (let i = 0; i < 3; i++) await tap(45, 48);
  const complete = button("できた！");
  await expect(complete).toBeDisabled();
  await tap(...nearEachQuill[0]);
  await button("2本目のペン").click();
  await tap(...nearEachQuill[1]);
  await tap(...nearEachQuill[2]);
  await expect(complete).toBeEnabled();
  await complete.click();

  const result = page.locator(".design3-result");
  const motion = result.locator('[data-savanna-motion="porcupine-quills"]');
  await expect(motion.locator(".porcupine-quill-grow > use")).toHaveCount(35);
  await expect(motion.locator('defs g[fill="#E9DECA"] > path')).toHaveCount(3);
  await expect(motion.locator('defs polyline[stroke="#55443c"]')).toHaveCount(1);
  await expect(motion.locator('defs polyline[stroke="#7c6f69"]')).toHaveCount(2);
  await expect(motion.locator(".porcupine-quill-grow [stroke]")).toHaveCount(0);
  await expect(result.locator(".comparison-overlay")).not.toHaveAttribute("data-wait-for-art");
  await result.locator(".comparison-stage").screenshot({
    path: testInfo.outputPath("porcupine-quills.png"),
  });
});

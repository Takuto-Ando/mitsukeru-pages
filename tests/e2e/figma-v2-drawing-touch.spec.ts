import { expect, test } from "./fixtures";
import type { Page } from "@playwright/test";

async function openDrawing(page: Page) {
  await page.addInitScript(() => {
    localStorage.setItem("zooketch-replica-tutorial-v2", "1");
    Object.defineProperty(navigator, "mediaDevices", {
      configurable: true,
      value: {
        getUserMedia: async () => {
          throw new DOMException("Denied", "NotAllowedError");
        },
      },
    });
  });
  await page.goto("./");
  const button = (name: string) =>
    page.getByRole("button", { name, exact: true });
  await button("つづきから").click();
  await button("シャッター").click();
  await button("修正").click();
  await button("キリン").click();
  await button("描いてもらう").click();
  await button("スケッチの準備を確認してつぎへ").click();
  await button("課題を確認してつぎへ").click();
  const canvas = page.getByTestId("canvas");
  await expect(canvas).toBeVisible();
  return canvas;
}

test("描画中は二本目の指で消しゴムが飛ばない", async ({ page }) => {
  const canvas = await openDrawing(page);
  await expect(canvas).toHaveCSS("touch-action", "none");
  await page.getByRole("button", { name: "消しゴム", exact: true }).click();
  const positions = await canvas.evaluate((element) => {
    const ring =
      element.parentElement!.querySelector<HTMLElement>(".eraser-ring")!;
    const rect = element.getBoundingClientRect();
    function pointer(type: string, pointerId: number, ratio: number) {
      element.dispatchEvent(
        new PointerEvent(type, {
          pointerType: "touch",
          pointerId,
          isPrimary: pointerId === 1,
          button: 0,
          clientX: rect.left + rect.width * ratio,
          clientY: rect.top + rect.height * ratio,
          bubbles: true,
          cancelable: true,
        }),
      );
    }
    pointer("pointerdown", 1, 0.5);
    const first = ring.style.transform;
    pointer("pointerdown", 2, 0.8);
    pointer("pointermove", 2, 0.85);
    const afterPalm = ring.style.transform;
    pointer("pointermove", 1, 0.55);
    const afterFirstMove = ring.style.transform;
    pointer("pointerup", 1, 0.55);
    return { first, afterPalm, afterFirstMove };
  });
  expect(positions.first).not.toBe("");
  expect(positions.afterPalm).toBe(positions.first);
  expect(positions.afterFirstMove).not.toBe(positions.first);
});

test("画用紙の外へ出た指で用紙の端や戻った位置に線を引かない", async ({ page }) => {
  const canvas = await openDrawing(page);
  const ink = await canvas.evaluate(async (element: HTMLCanvasElement) => {
    const paper = element.closest(".drawing-paper")!.getBoundingClientRect();
    const canvasBox = element.getBoundingClientRect();
    const y = paper.top + paper.height * 0.52;
    const x = (ratio: number) => paper.left + paper.width * ratio;
    const point = (type: string, clientX: number, clientY: number) => {
      element.dispatchEvent(new PointerEvent(type, {
        pointerType: "touch", pointerId: 1, isPrimary: true, button: 0,
        buttons: type === "pointerup" ? 0 : 1, clientX, clientY,
        bubbles: true, cancelable: true,
      }));
    };
    point("pointerdown", x(0.25), y);
    point("pointermove", x(0.33), y);
    point("pointermove", x(0.34), canvasBox.top - 16);
    point("pointermove", x(0.75), canvasBox.top - 16);
    point("pointermove", x(0.75), y);
    point("pointerup", x(0.75), y);
    await new Promise<void>((resolve) =>
      requestAnimationFrame(() => requestAnimationFrame(() => resolve())),
    );
    const context = element.getContext("2d")!;
    const canvasX = (clientX: number) =>
      Math.round((clientX - canvasBox.left) * element.width / canvasBox.width);
    const canvasY = (clientY: number) =>
      Math.round((clientY - canvasBox.top) * element.height / canvasBox.height);
    function containsInk(left: number, top: number, width: number, height: number) {
      return context.getImageData(left, top, width, height).data.some(
        (value, index) => index % 4 === 3 && value > 0,
      );
    }
    return {
      intended: containsInk(canvasX(x(0.29)) - 2, canvasY(y) - 2, 5, 5),
      edge: containsInk(canvasX(x(0.46)), 0, canvasX(x(0.8)) - canvasX(x(0.46)), 12),
      reentry: containsInk(
        canvasX(x(0.6)), canvasY(paper.top), canvasX(x(0.86)) - canvasX(x(0.6)), canvasY(y) - canvasY(paper.top) + 5,
      ),
    };
  });
  expect(ink).toEqual({ intended: true, edge: false, reentry: false });
});

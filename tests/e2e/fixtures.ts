import { test as base, type Page } from "@playwright/test";
import photoModel from "../../src/recognition/bioclip-model.json" with { type: "json" };
import { taskById } from "../../src/content/tasks";
export { expect, type Page } from "@playwright/test";
import { expect } from "@playwright/test";

export const viewportEdge = (page: Page, side: "top" | "bottom") =>
  page.locator(`.replica-viewport-edge[data-edge="${side}"]`);

export async function expectViewportEdges(page: Page, top: string, bottom: string) {
  for (const [side, color] of [["top", top], ["bottom", bottom]] as const) {
    const edge = viewportEdge(page, side);
    await expect(edge).toHaveCSS("position", "fixed");
    await expect(edge).toHaveCSS("background-color", color);
    const bounds = (await edge.boundingBox())!;
    const viewport = page.viewportSize()!;
    expect(bounds.width).toBe(viewport.width);
    expect(bounds.height).toBeGreaterThan(10);
    expect(side === "top" ? bounds.y : bounds.y + bounds.height).toBe(
      side === "top" ? 0 : viewport.height,
    );
  }
}

export async function expectLoadingViewportEdges(
  page: Page,
  bottom: readonly number[] = [103, 102, 99],
) {
  await expect(page.locator('meta[name="theme-color"]')).toHaveAttribute(
    "content", "#676663",
  );
  for (const [side, expected] of [["top", [103, 102, 99]], ["bottom", bottom]] as const) {
    const edge = viewportEdge(page, side);
    await expect(edge).toHaveCSS("visibility", "visible");
    const rgba = await edge.evaluate((element) => {
      const cell = document.createElement("canvas").getContext("2d")!;
      cell.fillStyle = getComputedStyle(element).backgroundColor;
      cell.fillRect(0, 0, 1, 1);
      return [...cell.getImageData(0, 0, 1, 1).data];
    });
    expect(rgba[3]).toBe(255);
    expected.forEach((channel, i) => expect(Math.abs(rgba[i] - channel)).toBeLessThanOrEqual(1));
  }
}

export function giraffeTongueStrokes() {
  const region = taskById.giraffe.scene.regions[0];
  const curve = Array.from({ length: 21 }, (_, index) => {
    const t = index / 20;
    return {
      x: region.x + region.width * (0.2 + 0.6 * t),
      y: region.y + region.height * (0.25 + 0.5 * Math.sin(t * Math.PI)),
    };
  });
  return [curve.slice(0, 3), curve.slice(-3), curve];
}

export async function drawGiraffeTongue(page: Page) {
  const canvas = page.getByTestId("canvas");
  await canvas.waitFor();
  const bounds = (await canvas.boundingBox())!;
  for (const stroke of giraffeTongueStrokes()) {
    for (const [index, { x, y }] of stroke.entries()) {
      await page.mouse.move(
        bounds.x + x * bounds.width,
        bounds.y + y * bounds.height,
      );
      if (!index) await page.mouse.down();
    }
    await page.mouse.up();
  }
}

export async function mockTutorialModels(
  page: Page,
  { photo = true, detector = true } = {},
) {
  if (photo)
    await page.route(photoModel.url, (route) =>
      route.fulfill({
        body: "mock model asset",
        headers: { "Access-Control-Allow-Origin": "*" },
      }),
    );
  if (detector)
    await page.route("**/models/yolox*.onnx", (route) =>
      route.fulfill({ body: Buffer.alloc(3_659_407) }),
    );
}

export async function useTestCamera(page: Page, completedTutorial: boolean) {
  await page.addInitScript((completed) => {
    if (completed) localStorage.setItem("zooketch-replica-tutorial-v2", "1");
    const track = { stop() {} };
    Object.defineProperty(navigator, "mediaDevices", {
      configurable: true,
      value: {
        getUserMedia: async (constraints: MediaStreamConstraints) => {
          document.documentElement.dataset.cameraRequested =
            JSON.stringify(constraints);
          return { getTracks: () => [track], getVideoTracks: () => [track] };
        },
      },
    });
    Object.defineProperties(HTMLVideoElement.prototype, {
      srcObject: { configurable: true, set() {}, get: () => null },
      videoWidth: { configurable: true, get: () => 640 },
      videoHeight: { configurable: true, get: () => 480 },
      play: {
        configurable: true,
        value(this: HTMLVideoElement) {
          this.dispatchEvent(new Event("loadeddata"));
          return Promise.resolve();
        },
      },
    });
    const drawImage = CanvasRenderingContext2D.prototype.drawImage;
    CanvasRenderingContext2D.prototype.drawImage = function (
      ...args: Parameters<typeof drawImage>
    ) {
      if (args[0] instanceof HTMLVideoElement) {
        this.fillStyle = "#74bbb0";
        this.fillRect(0, 0, this.canvas.width, this.canvas.height);
        return;
      }
      return drawImage.apply(this, args);
    };
  }, completedTutorial);
}

export const test = base.extend<{
  testLiveModel: boolean;
  isolateModels: void;
}>({
  testLiveModel: [false, { option: true }],
  isolateModels: [
    async ({ context, testLiveModel }, use) => {
      // Each test gets a fresh storage partition. Never download the 87 MB
      // remote model in every test, or the local detector outside its own tests.
      await context.route(photoModel.url, (route) => route.abort());
      if (!testLiveModel)
        await context.route("**/models/*.onnx", (route) => route.abort());
      // Public smoke runs must never add test sketches to the research Drive.
      await context.route("**/__zooketch-share", (route) => {
        const origin = route.request().headers().origin;
        return route.fulfill({
          status: 204,
          headers: origin ? { "Access-Control-Allow-Origin": origin } : {},
        });
      });
      await use();
    },
    { auto: true },
  ],
});

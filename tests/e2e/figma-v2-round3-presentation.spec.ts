import { expect, expectViewportEdges, test, viewportEdge } from "./fixtures";

test("課題はフェードで出入りし、背景と吹き出しの位置が安定する", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  const drawingModule = /\/(?:assets\/ReplicaDrawingScreens-[^/]+\.js|src\/replica\/ReplicaDrawingScreens\.tsx)(?:\?|$)/;
  let releaseDrawing!: () => void;
  const drawingReady = new Promise<void>((resolve) => { releaseDrawing = resolve; });
  await page.route(drawingModule, async (route) => {
    await drawingReady;
    await route.continue();
  });
  await page.addInitScript(() => {
    localStorage.setItem("zooketch-replica-tutorial-v2", "1");
    Object.defineProperty(navigator, "mediaDevices", {
      value: {
        getUserMedia: async () => {
          throw new DOMException("Permission denied", "NotAllowedError");
        },
      },
    });
  });
  const button = (name: string) =>
    page.getByRole("button", { name, exact: true });
  await page.goto("./");
  await button("つづきから").click();
  await expect(page.locator(".replica-screen[data-resume-entry]")).toHaveCSS(
    "animation-name",
    "resume-camera-in",
  );
  const prompt = page.locator(".camera-pitsune .bubble-line-text");
  await expect(prompt).not.toHaveAttribute("data-tight");
  await expect(prompt).toHaveCSS("letter-spacing", "normal");
  await expect(prompt).toHaveCSS("animation-name", "card-fade-up");
  expect(await prompt.evaluate((node) => getComputedStyle(node).fontSize))
    .toBe(await prompt.evaluate((node) => getComputedStyle(node.closest(".pitsune-bubble")!).fontSize));
  await button("シャッター").click();
  await button("修正").click();
  await button("キリン").click();
  await button("描いてもらう").click();
  await button("スケッチの準備を確認してつぎへ").click();

  const challenge = page.locator(".design3-challenge");
  await expect(challenge).toBeVisible();
  const fade = await challenge.evaluate(async (node) => {
    const animation = node.getAnimations()[0];
    animation.pause();
    await animation.ready;
    const describe = (selector: string) =>
      node.querySelector(selector)!.getBoundingClientRect();
    animation.currentTime = 100;
    const initial = [describe("h1").top, describe(".challenge-background").top];
    const middleOpacity = Number(getComputedStyle(node).opacity);
    animation.currentTime = 340;
    const background = describe(".challenge-background");
    return {
      heading: initial[0] - describe("h1").top,
      background: initial[1] - background.top,
      middleOpacity,
      finalOpacity: Number(getComputedStyle(node).opacity),
      fullWidth: Math.abs(background.width - innerWidth) < 1,
    };
  });
  expect(fade.heading).toBeCloseTo(0, 0);
  expect(fade.background).toBeCloseTo(0, 0);
  expect(fade.middleOpacity).toBeGreaterThan(0);
  expect(fade.middleOpacity).toBeLessThan(1);
  expect(fade.finalOpacity).toBe(1);
  expect(fade.fullWidth).toBe(true);
  await expectViewportEdges(page, "rgb(249, 168, 70)", "rgb(249, 168, 70)");
  await expect(viewportEdge(page, "top")).toHaveCSS("animation-name", "scene-edge-in");
  const background = challenge.locator(".challenge-background");
  await expect(background).toHaveCSS("background-color", "rgb(249, 168, 70)");
  const pattern = () =>
    background.evaluate((element) => {
      const style = getComputedStyle(element, "::before");
      return {
        animation: style.animationName,
        opacity: style.opacity,
        pointer: style.pointerEvents,
        position: style.position,
        size: [...new Set(style.backgroundSize.split(", "))],
        offset: style.backgroundPosition,
      };
    });
  expect(await pattern()).toEqual({
    animation: "sketch-pattern-drift",
    opacity: "0.11",
    pointer: "none",
    position: "absolute",
    size: ["80px 80px"],
    offset: "0px 0px, 40px 40px",
  });
  await page.evaluate(() => {
    document.addEventListener("animationstart", (event) => {
      if (event.animationName !== "scene-edge-out") return;
      const canvas = document.querySelector('[data-testid="canvas"]');
      document.documentElement.dataset.canvasBelowFade = String(
        Boolean(canvas && canvas.getBoundingClientRect().height > 0),
      );
    });
  });
  try {
    const requestingDrawing = page.waitForRequest(drawingModule);
    await button("課題を確認してつぎへ").click();
    await requestingDrawing;
    await expect(challenge).toHaveCSS("opacity", "1");
    await expect(challenge).not.toHaveAttribute("data-leaving");
    await expect(page.getByTestId("canvas")).toHaveCount(0);
  } finally {
    releaseDrawing();
  }
  await expect(page.locator("html")).toHaveAttribute("data-canvas-below-fade", "true");
  await expect(page.getByTestId("canvas")).toBeVisible({ timeout: 15_000 });
  await expect(challenge).toHaveCount(0);
  await page.emulateMedia({ reducedMotion: "reduce" });
  const ruby = page.locator(".mission-pitsune-row ruby[data-reading]");
  expect(await ruby.count()).toBeGreaterThan(1);
  expect(
    await ruby.evaluateAll(
      (elements) =>
        new Set(
          elements.map((element) =>
            getComputedStyle(element, "::after").getPropertyValue("font-size"),
          ),
        ).size,
    ),
  ).toBe(1);
});

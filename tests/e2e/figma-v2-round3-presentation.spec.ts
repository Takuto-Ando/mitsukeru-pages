import { expect, test, viewportEdge } from "./fixtures";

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
  async function holdScreenTap(name: string) {
    const tap = button(name);
    await expect(tap).toBeVisible();
    const bounds = (await tap.boundingBox())!;
    await page.mouse.move(bounds.x + bounds.width / 2, bounds.y + bounds.height / 2);
    await page.mouse.down();
    expect(await tap.evaluate((node) => ({
      active: node.matches(":active"),
      background: getComputedStyle(node).backgroundColor,
      scale: getComputedStyle(node).scale,
    }))).toEqual({ active: true, background: "rgba(0, 0, 0, 0)", scale: "none" });
    await page.mouse.up();
  }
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
  const easel = page.locator('.design3-intro[data-entry-lettering="loading"]');
  await expect(easel).toHaveCSS("background-color", "rgb(255, 250, 240)");
  expect(await easel.evaluate((node) => {
    const ground = getComputedStyle(node, "::before");
    return [ground.backgroundColor, ground.borderTopLeftRadius];
  })).toEqual(["rgb(223, 230, 195)", expect.stringContaining("50%")]);
  await page.evaluate(() => {
    const shell = document.querySelector(".replica-app")!;
    const observer = new MutationObserver(() => {
      if (shell.getAttribute("data-screen") !== "challenge") return;
      observer.disconnect();
      const color = (node: Element, pseudo?: string) =>
        getComputedStyle(node, pseudo).backgroundColor;
      const previous = shell.querySelector("[inert] > .design3-intro")!;
      const colors = [
        color(document.documentElement),
        color(document.body),
        color(shell.querySelector('[data-edge="top"]')!),
        color(shell.querySelector('[data-edge="bottom"]')!),
        color(previous),
        color(previous, "::before"),
      ];
      document.documentElement.dataset.challengeEntryColors = colors.join("|");
    });
    observer.observe(shell, { attributeFilter: ["data-screen"] });
  });
  await holdScreenTap("スケッチの準備を確認してつぎへ");

  const challenge = page.locator(".design3-challenge");
  await expect(challenge).toBeVisible();
  await expect(page.locator("html")).toHaveAttribute(
    "data-challenge-entry-colors",
    [
      "rgb(255, 250, 240)",
      "rgb(223, 230, 195)",
      "rgb(255, 250, 240)",
      "rgb(223, 230, 195)",
      "rgb(255, 250, 240)",
      "rgb(223, 230, 195)",
    ].join("|"),
  );
  await expect(easel.locator("..")).toHaveAttribute("inert", "");
  await expect(page.locator("html")).toHaveCSS("transition-duration", "0.235s");
  await expect(easel).toHaveCSS("background-color", "rgb(249, 168, 70)");
  await expect(page.locator("html")).toHaveCSS("background-color", "rgb(249, 168, 70)");
  await expect(page.locator('meta[name="theme-color"]')).not.toHaveAttribute("content");
  await expect(page.locator("body")).toHaveCSS("background-color", "rgb(249, 168, 70)");
  await expect(challenge).toHaveCSS("position", "absolute");
  await expect(challenge).toHaveCSS("transition-duration", "0.34s");
  const fade = await challenge.evaluate(async (node) => {
    const transition = node.getAnimations().find(
      (animation) => animation instanceof CSSTransition &&
        animation.transitionProperty === "opacity",
    );
    transition?.pause();
    await transition?.ready;
    const describe = (selector: string) =>
      node.querySelector(selector)!.getBoundingClientRect();
    if (transition) transition.currentTime = 100;
    const initial = [describe("h1").top, describe(".challenge-background").top];
    const middleOpacity = Number(getComputedStyle(node).opacity);
    if (transition) transition.currentTime = 340;
    const background = describe(".challenge-background");
    const frame = node.getBoundingClientRect();
    return {
      heading: initial[0] - describe("h1").top,
      background: initial[1] - background.top,
      middleOpacity: transition ? middleOpacity : undefined,
      finalOpacity: Number(getComputedStyle(node).opacity),
      fullViewport: frame.top === 0 && frame.bottom === innerHeight &&
        Math.abs(background.width - innerWidth) < 1,
    };
  });
  expect(fade.heading).toBeCloseTo(0, 0);
  expect(fade.background).toBeCloseTo(0, 0);
  if (fade.middleOpacity !== undefined) {
    expect(fade.middleOpacity).toBeGreaterThan(0);
    expect(fade.middleOpacity).toBeLessThan(1);
  }
  expect(fade.finalOpacity).toBe(1);
  expect(fade.fullViewport).toBe(true);
  for (const side of ["top", "bottom"] as const) {
    const edge = viewportEdge(page, side);
    await expect(edge).toHaveCSS("visibility", "hidden");
  }
  const background = challenge.locator(".challenge-background");
  await expect(background).toHaveCSS("background-color", "rgba(0, 0, 0, 0)");
  const groundColor = await easel.evaluate((node) =>
    getComputedStyle(node, "::before").backgroundColor,
  );
  expect(groundColor).toBe("rgb(249, 168, 70)");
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
    document.addEventListener("transitionstart", (event) => {
      if (event.propertyName !== "opacity" || !(event.target instanceof Element) ||
          !event.target.matches(".design3-challenge[data-leaving]")) return;
      const canvas = document.querySelector('[data-testid="canvas"]');
      document.documentElement.dataset.canvasBelowFade = String(
        Boolean(canvas && !canvas.closest("[inert]") && canvas.getBoundingClientRect().height > 0),
      );
      const top = document.querySelector('[data-edge="top"]')!;
      const bottom = document.querySelector('[data-edge="bottom"]')!;
      document.documentElement.dataset.drawFadeEdges = String(
        getComputedStyle(top).visibility === "hidden" &&
        getComputedStyle(bottom).visibility === "hidden" &&
        canvas !== null &&
        getComputedStyle(canvas.closest("[data-sketch-stage]")!).backgroundColor ===
          getComputedStyle(document.documentElement).backgroundColor,
      );
    });
  });
  try {
    const requestingDrawing = page.waitForRequest(drawingModule);
    await holdScreenTap("課題を確認してつぎへ");
    await requestingDrawing;
    await expect(challenge).toHaveCSS("opacity", "1");
    await expect(challenge).not.toHaveAttribute("data-leaving");
    await expect(page.getByTestId("canvas")).toHaveCount(0);
  } finally {
    releaseDrawing();
  }
  await expect(page.locator("html")).toHaveAttribute("data-canvas-below-fade", "true");
  await expect(page.locator("html")).toHaveAttribute("data-draw-fade-edges", "true");
  await expect(page.getByTestId("canvas")).toBeVisible({ timeout: 15_000 });
  await expect(challenge).toHaveCount(0);
  await expect(page.locator("html")).toHaveCSS("background-color", "rgb(255, 250, 240)");
  await expect(viewportEdge(page, "top")).toHaveCSS("visibility", "visible");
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

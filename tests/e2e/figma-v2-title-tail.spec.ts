import { expect, test } from "./fixtures";

test.use({ reducedMotion: "no-preference" });

test("トップの尻尾は読み込みと画面回転で比率を保ち、原稿の位置で揺れる", async ({
  page,
}) => {
  let releaseImage!: () => void;
  const imageReady = new Promise<void>((resolve) => {
    releaseImage = resolve;
  });
  await page.route("**/figma/entry/tail.svg", async (route) => {
    await imageReady;
    await route.continue();
  });

  await page.goto("./", { waitUntil: "domcontentloaded" });
  const tail = page.locator(".design3-title-tail");
  await expect(tail).toBeVisible();
  const size = () =>
    tail.evaluate((image: HTMLImageElement) => {
      const style = getComputedStyle(image);
      const width = parseFloat(style.width);
      const height = parseFloat(style.height);
      return {
        width,
        height,
        overflowsPage: document.documentElement.scrollWidth > innerWidth ||
          document.documentElement.scrollHeight > innerHeight,
      };
    });

  const beforeLoad = await size();
  releaseImage();
  await tail.evaluate((image: HTMLImageElement) => image.decode());
  const afterLoad = await size();
  expect(beforeLoad.width).toBeCloseTo(afterLoad.width, 1);
  expect(beforeLoad.height).toBeCloseTo(afterLoad.height, 1);

  for (const viewport of [
    { width: 320, height: 568 },
    { width: 390, height: 844 },
    { width: 568, height: 320 },
    { width: 844, height: 390 },
    { width: 1440, height: 920 },
  ]) {
    await page.setViewportSize(viewport);
    const { width, height, overflowsPage } = await size();
    // The SVG includes the shadow around Figma's 329.98 × 332.85 vector.
    const expectedWidth =
      362.806 * Math.min(viewport.width / 402, viewport.height / 730, 1);
    expect(Math.abs(width - expectedWidth)).toBeLessThan(1);
    expect(height / width).toBeCloseTo(365.978 / 362.806, 2);
    expect(overflowsPage).toBe(false);
  }

  const motionSamples = await tail.evaluate((image) => {
    const sway = image
      .getAnimations()
      .find(
        (animation) =>
          (animation as CSSAnimation).animationName === "title-tail-sway",
      )!;
    sway.pause();
    return [0, 1540, 2992].map((time) => {
      sway.currentTime = time;
      const transform = new DOMMatrix(getComputedStyle(image).transform);
      const bounds = image.getBoundingClientRect();
      const copy = document.querySelector(".design3-title-heading")!.getBoundingClientRect();
      return {
        reachesUpperEdge: bounds.top < 0 && bounds.bottom > 0,
        clearsCopy: bounds.bottom < copy.top,
        scale: Math.hypot(transform.a, transform.b),
        angle: Math.atan2(transform.b, transform.a),
      };
    });
  });
  for (const { scale, reachesUpperEdge, clearsCopy } of motionSamples) {
    expect(scale).toBeCloseTo(1, 4);
    expect(reachesUpperEdge).toBe(true);
    expect(clearsCopy).toBe(true);
  }
  expect(motionSamples[0].angle).not.toBeCloseTo(motionSamples[1].angle, 2);
  expect(motionSamples[0].angle).not.toBeCloseTo(motionSamples[2].angle, 2);
});

test("初期画面の原稿と同じ位置にロゴ・入口・Language・線を表示する", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.setViewportSize({ width: 402, height: 874 });
  await page.goto("./");
  const language = page.getByText("Language", { exact: true });
  await expect(language).toBeVisible();
  await expect(page.getByRole("button", { name: "Language" })).toHaveCount(0);
  await expect(page.getByRole("link", { name: "Language" })).toHaveCount(0);
  for (const height of [874, 730]) {
    await page.setViewportSize({ width: 402, height });
    const topInset = height === 874 ? 0 : -62;
    for (const [locator, x, y, width, h] of [
      [page.locator(".design3-title h1 img"), 58, 389.52, 285.47, 66.48],
      [page.getByRole("button", { name: "はじめから", exact: true }), 55, 512, 292, 69],
      [page.getByRole("button", { name: "つづきから", exact: true }), 112.18, 608, 177.65, 56],
      [language, 154, 713, 93.11, 29],
      [page.locator(".design3-title-trail"), 222.49, 623.6, 221.795, 246.818],
    ] as const) {
      const box = (await locator.boundingBox())!;
      for (const [rendered, reference] of [
        [box.x, x], [box.y, y + topInset], [box.width, width], [box.height, h],
      ]) {
        expect(Math.abs(rendered - reference)).toBeLessThan(1);
      }
    }
    const tail = (await page.locator(".design3-title-tail").boundingBox())!;
    expect(Math.abs(tail.x - 57.7)).toBeLessThan(1);
    expect(Math.abs(tail.y - (-133.43 + topInset))).toBeLessThan(1);
  }
});

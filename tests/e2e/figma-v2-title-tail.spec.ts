import { expect, test } from "./fixtures";

test("トップの点線、しっぽ、タイトル、ボタンを順番に描く", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("./");
  const title = page.locator(".design3-title");
  await expect(title).toBeVisible();

  const frames = await title.evaluate(async (root) => {
    const animations = root.getAnimations({ subtree: true });
    for (const animation of animations) animation.pause();
    await Promise.all(animations.map((animation) => animation.ready));
    const style = (selector: string) =>
      getComputedStyle(root.querySelector(selector)!);
    return [0, 210, 330, 470, 740, 1530, 1680, 1820, 2160, 2860].map((time) => {
      for (const animation of animations) animation.currentTime = time;
      const outline = root.querySelector<SVGPathElement>(
        ".title-tail-sway path:first-of-type",
      )!;
      const motion = outline.getScreenCTM()!;
      const length = outline.getTotalLength();
      const scene = root.getBoundingClientRect();
      const tailPoints = Array.from({ length: 160 }, (_, i) =>
        outline.getPointAtLength((length * i) / 159).matrixTransform(motion),
      );
      const curve = root.querySelector<SVGPathElement>(".title-drawn-curve")!;
      const curveOffset = parseFloat(getComputedStyle(curve).strokeDashoffset);
      const curveTip = curve
        .getPointAtLength(curve.getTotalLength() * (1 - curveOffset))
        .matrixTransform(curve.getScreenCTM()!);
      return {
        trail: parseFloat(style(".title-trail-reveal").strokeDashoffset),
        curve: curveOffset,
        tail: Number(style(".title-tail-travel").opacity),
        tailLeft: Math.min(...tailPoints.map((p) => p.x)) - scene.left,
        tipGap: Math.min(
          ...tailPoints.map((p) =>
            Math.hypot(p.x - curveTip.x, p.y - curveTip.y),
          ),
        ),
        tailSway: style(".title-tail-sway").transform,
        copy: Number(style(".design3-title-tagline").opacity),
        heading: Number(style(".design3-title-heading h1").opacity),
        start: style(".design3-start").visibility,
        resume: style(".design3-continue").visibility,
        language: style(".design3-title-language").visibility,
      };
    });
  });
  expect(frames[0]).toMatchObject({
    trail: 1,
    curve: 1,
    tail: 0,
    heading: 0,
    start: "hidden",
  });
  expect(frames[1].trail).toBeLessThan(frames[0].trail);
  expect(frames[2].trail).toBeLessThan(frames[1].trail);
  expect(frames[3]).toMatchObject({ trail: 0, curve: 1, tail: 0 });
  expect(frames[4].curve).toBeLessThan(1);
  expect(frames[4].tail).toBe(1);
  expect(frames[4].tailLeft).toBeGreaterThan(0);
  expect(frames[4].tipGap).toBeLessThan(6);
  expect(frames[4].heading).toBe(0);
  expect(frames[5]).toMatchObject({ curve: 0, tail: 1, start: "hidden" });
  expect(frames[5].copy).toBeGreaterThan(0);
  expect(frames[5].heading).toBeGreaterThan(0);
  expect(frames[5].heading).toBeLessThan(frames[5].copy);
  expect(frames[6]).toMatchObject({ start: "visible", resume: "hidden" });
  expect(frames[7]).toMatchObject({ resume: "visible", language: "hidden" });
  expect(frames[8]).toMatchObject({ language: "visible" });
  expect(frames[9].tailSway).not.toBe(frames[8].tailSway);
});

test("初期画面の原稿の寸法を保ち、画面外へ模様が続く", async ({ page }) => {
  await page.setViewportSize({ width: 402, height: 874 });
  await page.goto("./");
  const language = page.getByRole("button", { name: "Language", exact: true });
  await expect(language).toBeEnabled();
  const art = page.locator(".title-artwork");
  await expect(art.locator(".title-dot")).toHaveAttribute("d", /^(?:[^M]*M){7}[^M]*$/);
  await expect(art.locator(".title-trail-reveal")).toHaveCount(1);

  for (const height of [874, 730]) {
    await page.setViewportSize({ width: 402, height });
    const top = height === 874 ? 0 : -62;
    for (const [locator, x, y, width, h] of [
      [page.locator(".design3-title h1 img"), 58, 389.52, 285.47, 66.48],
      [
        page.getByRole("button", { name: "はじめから", exact: true }),
        55,
        512,
        292,
        69,
      ],
      [
        page.getByRole("button", { name: "つづきから", exact: true }),
        112.18,
        608,
        177.65,
        56,
      ],
      [language, 154, 713, 93.11, 29],
      [art, 0, 0, 402, 874],
    ] as const) {
      const box = (await locator.boundingBox())!;
      for (const [rendered, reference] of [
        [box.x, x],
        [box.y, y + top],
        [box.width, width],
        [box.height, h],
      ]) {
        expect(Math.abs(rendered - reference)).toBeLessThan(1);
      }
    }
  }
  for (const viewport of [
    { width: 320, height: 568 },
    { width: 568, height: 320 },
    { width: 430, height: 932 },
    { width: 1440, height: 920 },
  ]) {
    await page.setViewportSize(viewport);
    const bounds = (await art.boundingBox())!;
    const scale = Math.min(viewport.width / 402, viewport.height / 730, 1);
    expect(Math.abs(bounds.width - 402 * scale)).toBeLessThan(1);
    expect(bounds.height / bounds.width).toBeCloseTo(874 / 402, 3);
    const size = await page.evaluate(() => ({
      width: document.documentElement.scrollWidth,
      height: document.documentElement.scrollHeight,
    }));
    expect(size).toEqual(viewport);
  }
  const left = await art.locator(".title-curve-extension").boundingBox();
  const right = await art.locator(".title-dot-extension--end").boundingBox();
  expect(left!.x).toBeLessThan(0);
  expect(right!.x + right!.width).toBeGreaterThan(1440);
});

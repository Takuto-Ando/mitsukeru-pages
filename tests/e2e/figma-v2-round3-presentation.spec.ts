import { expect, test } from "./fixtures";

test("課題はフェードで出入りし、背景と吹き出しの位置が安定する", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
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
  await expect(page.locator("html")).toHaveCSS("background-color", "rgb(249, 168, 70)");
  await expect(page.locator("body")).toHaveCSS("background-color", "rgb(249, 168, 70)");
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
  await button("課題を確認してつぎへ").click();
  await expect(challenge).toHaveCSS("animation-name", "scene-fade-out");
  await expect(page.getByTestId("canvas")).toBeVisible({ timeout: 15_000 });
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

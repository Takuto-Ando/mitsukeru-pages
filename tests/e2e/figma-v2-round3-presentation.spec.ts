import { expect, test } from "./fixtures";

test("課題は背景ごとスライドし、同じ吹き出しのふりがなは高さがそろう", async ({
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
  await button("シャッター").click();
  await button("修正").click();
  await button("キリン").click();
  await button("描いてもらう").click();
  await button("スケッチの準備を確認してつぎへ").click();

  const challenge = page.locator(".design3-challenge");
  await expect(challenge).toBeVisible();
  const displacement = await challenge.evaluate(async (node) => {
    const slide = node.getAnimations()[0];
    slide.pause();
    await slide.ready;
    const describe = (selector: string) =>
      node.querySelector(selector)!.getBoundingClientRect();
    slide.currentTime = 200;
    const moving = [describe("h1").top, describe(".challenge-background").top];
    slide.currentTime = 400;
    const background = describe(".challenge-background");
    return {
      heading: moving[0] - describe("h1").top,
      background: moving[1] - background.top,
      fullWidth: Math.abs(background.width - innerWidth) < 1,
    };
  });
  expect(displacement.heading).toBeLessThan(-2);
  expect(displacement.heading).toBeCloseTo(displacement.background, 0);
  expect(displacement.fullWidth).toBe(true);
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
  await page.emulateMedia({ reducedMotion: "reduce" });
  expect((await pattern()).animation).toBe("none");
  await button("課題を確認してつぎへ").click();
  await expect(page.getByTestId("canvas")).toBeVisible({ timeout: 15_000 });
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

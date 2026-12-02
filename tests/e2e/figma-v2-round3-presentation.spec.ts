import { expect, test } from "./fixtures";

test("課題の背景だけが動き、同じ吹き出しのふりがなは高さがそろう", async ({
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
  await button("シャッター").click();
  await button("修正").click();
  await button("キリン").click();
  await button("描いてもらう").click();
  await button("スケッチの準備を確認してつぎへ").click();

  const challenge = page.locator(".design3-challenge");
  await expect(challenge).toBeVisible();
  const html = page.locator("html");
  await expect(html).toHaveCSS("background-color", "rgb(249, 168, 70)");
  await expect(page.locator('meta[name="theme-color"]')).toHaveAttribute(
    "content",
    "rgb(249, 168, 70)",
  );
  await expect(page.locator("body")).toHaveCSS(
    "background-color",
    "rgba(0, 0, 0, 0)",
  );
  const pattern = () =>
    html.evaluate((element) => {
      const style = getComputedStyle(element);
      return {
        animation: style.animationName,
        hasDots: style.backgroundImage.includes("radial-gradient"),
        repeat: [...new Set(style.backgroundRepeat.split(", "))],
        size: [...new Set(style.backgroundSize.split(", "))],
      };
    });
  expect(await pattern()).toEqual({
    animation: "sketch-pattern-drift",
    hasDots: true,
    repeat: ["repeat"],
    size: ["80px 80px"],
  });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect(html).toHaveCSS("animation-name", "none");
  await expect(html).toHaveCSS("background-position", "16px 16px, 56px 56px");
  await button("課題を確認してつぎへ").click();
  await expect(page.getByTestId("canvas")).toBeVisible({ timeout: 15_000 });
  await expect(html).toHaveCSS("background-image", "none");
  await expect(page.locator('meta[name="theme-color"]')).toHaveAttribute(
    "content",
    "rgb(255, 250, 240)",
  );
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

import { expect, test } from "./fixtures";

test("年齢の自動設定・手動変更・チュートリアル再開と難易度に合う課題", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 568 });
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
  const screen = page.locator(".replica-app");
  await page.goto("./");
  await button("はじめから").click();
  const start = page.getByRole("dialog", {
    name: "あなたの年齢を教えてください。",
  });
  await expect(start).toBeVisible();
  const ageHeading = start.getByRole("heading");
  await expect(ageHeading).toHaveCSS(
    "font-weight",
    process.env.VITE_ADOBE_FONTS_KIT_ID ? "600" : "700",
  );
  await expect(button("難易度 かんたん")).toBeVisible();
  const panel = start.locator(".observation-start-panel");
  const centeredAgeDigits = (name: string) =>
    button(name).evaluate((element) => {
      const digits = element.querySelector<HTMLElement>(".observation-age-value")!;
      const text = digits.getBoundingClientRect();
      const frame = element.getBoundingClientRect();
      const trailingSpace = parseFloat(getComputedStyle(digits).letterSpacing);
      return {
        x: (text.left + text.right - trailingSpace - frame.left - frame.right) / 2,
        y: (text.top + text.bottom - frame.top - frame.bottom) / 2,
      };
    });
  await page.setViewportSize({ width: 402, height: 874 });
  await expect(panel).toHaveCSS("width", "363px");
  const designPanel = (await panel.boundingBox())!;
  const consent = start.getByRole("checkbox", {
    name: "スケッチ・写真を研究用に送信",
  });
  await expect(consent).toBeChecked();
  const consentRow = (await start.locator(".observation-start-share").boundingBox())!;
  const defaultDifficulty = (await button("難易度 かんたん").boundingBox())!;
  const submit = (await button("決定！").boundingBox())!;
  expect(designPanel.width).toBeCloseTo(363, 0);
  expect(designPanel.height).toBeCloseTo(471, 0);
  expect(Math.abs(defaultDifficulty.y - designPanel.y - 276.83)).toBeLessThan(1);
  expect(Math.abs(consentRow.y - designPanel.y - 328)).toBeLessThan(1);
  expect(submit.y - consentRow.y - consentRow.height).toBeCloseTo(27, 0);
  const initialDigits = await centeredAgeDigits("10歳");
  expect(Math.abs(initialDigits.x)).toBeLessThan(1);
  expect(Math.abs(initialDigits.y)).toBeLessThan(1);
  await page.setViewportSize({ width: 320, height: 568 });
  await expect.poll(async () => (await panel.boundingBox())!.width).toBeCloseTo(289, 0);
  const panelY = (await panel.boundingBox())!.y;
  expect(
    (await start.getByRole("button", { name: "閉じる" }).boundingBox())!.y,
  ).toBeLessThan(panelY);
  await button("10歳").click();
  const ages = start.getByRole("group", { name: "年齢", exact: true });
  await expect(ages).toBeVisible();
  await expect(
    ages.getByRole("button", { name: "10歳", exact: true }),
  ).toHaveCSS("border-top-width", "0px");
  expect(
    await ages.evaluate(
      (element) => element.scrollHeight > element.clientHeight,
    ),
  ).toBe(true);
  await ages.getByRole("button", { name: "10歳", exact: true }).click();
  await expect(button("ふりがな ON")).toHaveAttribute("aria-pressed", "true");
  await expect(button("難易度 かんたん")).toBeVisible();
  await button("10歳").click();
  await ages.getByRole("button", { name: "11歳", exact: true }).click();
  await expect(button("ふりがな OFF")).toBeVisible();
  await expect(button("難易度 ふつう")).toBeVisible();
  await button("11歳").click();
  await ages.getByRole("button", { name: "18歳", exact: true }).click();
  const updatedDigits = await centeredAgeDigits("18歳");
  expect(Math.abs(updatedDigits.x)).toBeLessThan(1);
  expect(Math.abs(updatedDigits.y)).toBeLessThan(1);
  await expect(button("難易度 むずかしい")).toBeVisible();
  await button("ふりがな OFF").click();
  await button("難易度 むずかしい").click();
  await button("難易度 かんたん").click();
  await expect(button("難易度 ふつう")).toBeVisible();
  expect((await panel.boundingBox())!.y).toBe(panelY);
  await button("決定！").click();
  await expect(screen).toHaveAttribute("data-screen", "intro");

  await page.reload();
  await button("つづきから").click();
  await button("せってい").click();
  const profile = page.getByRole("dialog", { name: "せってい" });
  await expect(
    profile.locator(".observation-preferences .lucide-book-open-text"),
  ).toHaveCount(0);
  await expect(
    profile.getByRole("button", { name: "18歳", exact: true }),
  ).toBeVisible();
  await expect(button("ふりがな ON")).toBeVisible();
  await expect(button("難易度 ふつう")).toBeVisible();
  const settingsButtons = profile.locator(".observation-preference-row > button");
  const buttonWidths = await settingsButtons.evaluateAll((buttons) =>
    buttons.map((button) => button.getBoundingClientRect().width),
  );
  expect(buttonWidths).toHaveLength(3);
  expect(buttonWidths.every((width) => width === buttonWidths[0])).toBe(true);
  await button("端末に保存 ON").click();
  await expect(button("端末に保存 OFF")).toHaveAttribute(
    "aria-pressed",
    "false",
  );
  await button("難易度 ふつう").click();
  await expect(button("難易度 むずかしい")).toBeVisible();
  await button("チュートリアルを見る").click();
  await expect(screen).toHaveAttribute("data-screen", "intro");

  await page.reload();
  await button("つづきから").click();
  await button("せってい").click();
  await expect(button("端末に保存 OFF")).toBeVisible();
  const settingsPanel = profile.locator(".settings-content");
  await expect(settingsPanel).toHaveCSS("border-radius", "28px");
  await expect(profile.getByRole("heading")).toHaveCount(0);
  await expect(profile.getByRole("button", { name: "体験に戻る" })).toHaveCount(0);
  const focused = profile.locator(":focus");
  await expect(focused).toHaveCSS("outline-style", "none");
  await focused.press("Shift");
  await expect(focused).toHaveCSS("outline-style", "solid");
  const back = profile.getByRole("button", { name: "設定を閉じる" });
  const [panelBox, backBox] = await Promise.all([settingsPanel.boundingBox(), back.boundingBox()]);
  expect(panelBox!.y + panelBox!.height / 2).toBeCloseTo(568 / 2, 0);
  expect(backBox!.x).toBeCloseTo(panelBox!.x + 1, 0);
  expect(backBox!.y + backBox!.height).toBeLessThan(panelBox!.y);
  await back.click();
  await expect(profile).toBeHidden();
  const settings = button("せってい");
  await expect(settings).toBeFocused();
  await expect(settings).not.toHaveCSS("outline-color", "rgb(237, 152, 115)");
  await button("シャッター").click();
  await button("修正").click();
  await button("キリン").click();
  await button("描いてもらう").click();
  await expect(
    page.getByRole("heading", { name: "キリンのツノを描いてみよう！" }),
  ).toBeVisible();
  await expect(page.getByRole("img", { name: "難易度 3 / 3" })).toBeVisible();
});

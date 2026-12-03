import {
  drawGiraffeTongue,
  expect,
  expectLoadingViewportEdges,
  test,
  useTestCamera,
} from "./fixtures";

const surveyUrl = "https://forms.gle/Wn7UjPDGWspsbQEW9";

test("2回目の観察を終えるとアンケートを案内し、別タブで開く", async ({
  context,
  page,
}) => {
  test.setTimeout(75_000);
  await page.setViewportSize({ width: 402, height: 874 });
  await useTestCamera(page, true);
  await context.route(surveyUrl, (route) =>
    route.fulfill({ contentType: "text/html", body: "<title>Survey</title>" }),
  );

  const button = (name: string) =>
    page.getByRole("button", { name, exact: true });
  const camera = page.locator('.replica-app[data-screen="camera"]');
  const survey = page.getByRole("dialog", { name: /修了制作のアンケートに/ });
  const canvas = page.getByTestId("canvas");
  async function startObservation(animal: string) {
    await button("シャッター").click();
    await button("修正").click();
    await button(animal).click();
    await button("描いてもらう").click();
    await expect(canvas).toBeVisible({ timeout: 12_000 });
  }
  async function finishObservation(animateSurvey = false) {
    await button("できた！").click();
    await expect(button("写真を撮る")).toBeVisible({ timeout: 10_000 });
    if (animateSurvey) {
      await page.emulateMedia({ reducedMotion: "no-preference" });
    }
    await button("写真を撮る").click();
    await expect(camera).toBeVisible();
  }

  await page.goto("./");
  await button("つづきから").click();
  await startObservation("キリン");
  await drawGiraffeTongue(page);
  await finishObservation();
  await expect(survey).toHaveCount(0);

  await startObservation("ホロホロチョウ");
  const bounds = (await canvas.boundingBox())!;
  for (const [x, y] of [
    [0.45, 0.48],
    [0.49, 0.49],
    [0.54, 0.52],
  ]) {
    await page.mouse.move(
      bounds.x + x * bounds.width,
      bounds.y + y * bounds.height,
    );
    await page.mouse.down();
    await page.mouse.move(
      bounds.x + (x + 0.01) * bounds.width,
      bounds.y + y * bounds.height,
    );
    await page.mouse.up();
  }
  await finishObservation(true);
  await expect(survey).toBeVisible();
  await expect(survey.getByRole("button")).toHaveCount(0);
  await expect(survey.locator("ruby")).toHaveCount(0);
  await expect(survey).toHaveCSS("animation-name", "observation-dialog-pop");
  await expect(survey.locator("img")).toHaveAttribute("data-arrived", "true");
  await expect(survey.locator("img")).toHaveCSS(
    "animation-name",
    "survey-pitsune-pop, pitsune-breathe",
  );
  await expect(survey.locator("img")).toHaveCSS("animation-iteration-count", "1, infinite");
  await expect(survey).toHaveCSS("width", "363px");
  await expect(survey).toHaveCSS("height", "524px");
  await expectLoadingViewportEdges(page);
  await page.screenshot({
    path: test.info().outputPath("survey-request.png"),
    animations: "disabled",
  });

  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect(survey.locator("img")).toHaveCSS("animation-name", "none");
  const [popup] = await Promise.all([
    page.waitForEvent("popup"),
    survey.getByRole("link", { name: "アンケートへ", exact: true }).click(),
  ]);
  await popup.waitForURL(surveyUrl);
  await expect(survey).toHaveCount(0);
  await expect(camera).toBeVisible();
  await popup.close();
  await page.reload();
  await button("つづきから").click();
  await expect(survey).toHaveCount(0);
});

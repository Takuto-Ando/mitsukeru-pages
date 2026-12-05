import { tutorialSurveyUrl } from "../../src/research/tutorialSurvey";
import {
  drawGiraffeTongue,
  expect,
  expectLoadingViewportEdges,
  test,
  useTestCamera,
} from "./fixtures";

const surveyUrl = tutorialSurveyUrl(
  "?study=1",
  process.env.VITE_STUDY_FORM_URL,
);

const scenario = surveyUrl
  ? "初回の観察結果からアンケートを案内し、新しい観察でも案内する"
  : "フォームURLが設定されていない場合は観察結果に案内を出さない";

test(scenario, async ({ context, page }) => {
  test.setTimeout(75_000);
  await page.setViewportSize({ width: 402, height: 874 });
  await useTestCamera(page, true);
  await page.addInitScript(() =>
    localStorage.setItem("zooketch-survey-request-v1", "1"),
  );
  if (surveyUrl) {
    await context.route(surveyUrl, (route) =>
      route.fulfill({
        contentType: "text/html",
        body: "<title>Survey</title>",
      }),
    );
  }

  const button = (name: string) =>
    page.getByRole("button", { name, exact: true });
  const camera = page.locator('.replica-app[data-screen="camera"]');
  const result = page.locator('.replica-app[data-screen="result"]');
  const survey = page.getByRole("dialog", { name: /修了制作のアンケートに/ });
  const canvas = page.getByTestId("canvas");
  async function startObservation() {
    await button("シャッター").click();
    await expect(button("修正")).toBeVisible();
    await expect(survey).toHaveCount(0);
    await button("修正").click();
    await button("キリン").click();
    await button("描いてもらう").click();
    await expect(canvas).toBeVisible({ timeout: 12_000 });
    await expect(survey).toHaveCount(0);
  }
  async function finishObservation() {
    await button("できた！").click();
    const continueToResult = button("スケッチの結果を見る");
    await expect(continueToResult).toBeVisible();
    await expect(survey).toHaveCount(0);
    await continueToResult.click();
    await expect(result).toBeVisible();
    await expect(page.locator('[data-purpose="sketch"]')).toHaveCount(0);
  }

  await page.goto("./");
  await button("つづきから").click();
  await expect(survey).toHaveCount(0);
  await startObservation();
  await drawGiraffeTongue(page);
  await finishObservation();
  if (!surveyUrl) {
    await expect(button("写真を撮る")).toBeEnabled();
    await expect(survey).toHaveCount(0);
    return;
  }

  await expect(survey).toBeVisible();
  const close = survey.getByRole("button", { name: "閉じる", exact: true });
  await expect(survey.getByRole("button")).toHaveCount(1);
  await close.click();
  await expect(survey).toHaveCount(0);
  await expect(result).toBeVisible();
  await button("描きなおす").click();
  await drawGiraffeTongue(page);
  await finishObservation();
  await expect(button("写真を撮る")).toBeEnabled();
  await expect(survey).toHaveCount(0);

  await button("写真を撮る").click();
  await expect(camera).toBeVisible();
  await expect(survey).toHaveCount(0);
  await startObservation();
  await drawGiraffeTongue(page);
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await finishObservation();
  await expect(survey).toBeVisible();
  await expect(survey.locator("ruby")).toHaveCount(0);
  await expect(survey).toHaveCSS("animation-name", "observation-dialog-pop");
  await expect(survey.locator("img")).toHaveAttribute("data-arrived", "true");
  await expect(survey.locator("img")).toHaveCSS(
    "animation-name",
    "survey-pitsune-pop, pitsune-breathe",
  );
  await expect(survey.locator("img")).toHaveCSS(
    "animation-iteration-count",
    "1, infinite",
  );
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
  await expect(result).toBeVisible();
  await popup.close();
  await page.reload();
  await button("つづきから").click();
  await expect(camera).toBeVisible();
  await expect(survey).toHaveCount(0);
});

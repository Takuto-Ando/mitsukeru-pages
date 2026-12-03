import { drawGiraffeTongue, expect, test, useTestCamera } from "./fixtures";

test("同意後の撮影写真はスケッチ確定時に別の記録として提出される", async ({
  baseURL,
  context,
  page,
}) => {
  test.skip(
    process.env.E2E_PREVIEW !== "1" && !baseURL?.startsWith("https://"),
    "写真の提出は公開版ビルドの中継でのみ有効",
  );

  // Use the synthetic camera and intercept both uploads, including when this
  // test runs against the public deployment.
  await useTestCamera(page, true);
  await context.addInitScript(() => {
    if (navigator.serviceWorker)
      navigator.serviceWorker.register = () => Promise.reject();
  });
  const submissions: Record<string, unknown>[] = [];
  await context.route("**/__zooketch-share", (route) => {
    if (route.request().method() === "POST")
      submissions.push(route.request().postDataJSON());
    const origin = route.request().headers().origin;
    return route.fulfill({
      status: 204,
      headers: origin
        ? {
            "Access-Control-Allow-Origin": origin,
            "Access-Control-Allow-Headers": "Content-Type",
            "Access-Control-Allow-Methods": "POST, OPTIONS",
          }
        : {},
    });
  });

  const button = (name: string) => page.getByRole("button", { name, exact: true });
  const photoConsent = page.getByRole("checkbox", {
    name: "撮影した写真を研究用に自動で送る",
  });
  const sketchConsent = page.getByRole("checkbox", {
    name: "保存した絵を研究用に自動で送る",
  });
  await page.goto("./");
  await button("つづきから").click();
  await button("せってい").click();
  await expect(photoConsent).toBeVisible();
  await expect(photoConsent).not.toBeChecked();
  await sketchConsent.uncheck();
  await photoConsent.check();
  await expect(sketchConsent).not.toBeChecked();
  await sketchConsent.check();

  await page.reload();
  await button("つづきから").click();
  await button("せってい").click();
  await expect(photoConsent).toBeChecked();
  await button("設定を閉じる").click();

  await button("シャッター").click();
  await button("撮りなおす").click();
  await button("シャッター").click();
  await button("修正").click();
  await button("キリン").click();
  await button("描いてもらう").click();
  await button("スケッチの準備を確認してつぎへ").click();
  await button("課題を確認してつぎへ").click();
  await expect(page.getByTestId("canvas")).toBeVisible();
  expect(submissions).toEqual([]);

  await drawGiraffeTongue(page);
  await button("できた！").click();
  await expect.poll(() => submissions).toHaveLength(2);
  const photo = submissions.find((submission) => submission.kind === "photo");
  const sketch = submissions.find((submission) => submission.kind !== "photo");
  expect(photo).toMatchObject({
    groupId: "giraffe",
    taskName: "撮影写真",
    pngBase64: expect.stringMatching(/^iVBOR/),
  });
  expect(photo).not.toHaveProperty("strokes");
  expect(sketch).toMatchObject({ strokes: expect.any(Array) });
  expect(photo?.id).not.toBe(sketch?.id);
});

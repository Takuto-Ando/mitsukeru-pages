import { expect, mockTutorialModels, test, useTestCamera } from "./fixtures";

test("はじめてはつづきからが半透明で、遊んだ端末は次回から撮影を開ける", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await mockTutorialModels(page);
  await useTestCamera(page, false);
  await page.goto("./");
  const resume = page.getByRole("button", { name: "つづきから", exact: true });
  await expect(resume).toBeDisabled();
  await expect(resume).toHaveCSS("opacity", "0.5");
  await page.getByRole("button", { name: "はじめから" }).click();
  await page.getByRole("button", { name: "決定！" }).click();
  await expect(page.getByRole("button", { name: "こんにちは！" })).toBeVisible();
  await page.reload();
  await expect(resume).toBeEnabled();
  await expect(resume).toHaveCSS("opacity", "1");
  await expect(resume.locator(".design3-title-resume-mark")).toHaveCount(0);
  await expect(
    page.getByRole("dialog", { name: "Googleログインのデモ" }),
  ).toHaveCount(0);
  await resume.click();
  await expect(page.getByRole("button", { name: "シャッター" })).toBeVisible();
  await expect(
    page.getByRole("dialog", { name: "あなたの年齢を教えてください。" }),
  ).toHaveCount(0);
});

test("保存済みの作品があれば初回の記録がなくてもつづきからを押せる", async ({ page }) => {
  await mockTutorialModels(page);
  await page.goto("./");
  const resume = page.getByRole("button", { name: "つづきから", exact: true });
  await expect(resume).toBeDisabled();
  await page.evaluate(async () => {
    const database = await new Promise<IDBDatabase>((resolve, reject) => {
      const request = indexedDB.open("zooketch-figma-replica", 2);
      request.onupgradeneeded = () => {
        request.result.createObjectStore("gallery", { keyPath: "id" });
        request.result.createObjectStore("shareOutbox", { keyPath: "id" })
          .createIndex("queueState", ["queue", "state"]);
      };
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
    try {
      await new Promise<void>((resolve, reject) => {
        const transaction = database.transaction("gallery", "readwrite");
        transaction.objectStore("gallery").put({
          id: "previous-observation",
          createdAt: new Date().toISOString(),
          taskId: "giraffe",
          sketch: "replica-assets/giraffe-example.png",
        });
        transaction.oncomplete = () => resolve();
        transaction.onabort = () => reject(transaction.error);
      });
    } finally {
      database.close();
    }
  });
  await page.reload();
  await expect(resume).toBeEnabled();
  await expect(resume).toHaveCSS("opacity", "1");
});

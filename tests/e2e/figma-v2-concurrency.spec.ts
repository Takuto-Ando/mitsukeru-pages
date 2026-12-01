import { expect, test, type Page } from "./fixtures";

// C3: rapid repeated operations on the capture/review flow must not create
// duplicate records or lose the final selection.
const galleryDatabase = "zooketch-figma-replica";

async function savedObservations(page: Page) {
  return page.evaluate(async (name) => {
    const database = await new Promise<IDBDatabase>((resolve, reject) => {
      const request = indexedDB.open(name);
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
    try {
      return await new Promise<
        { id: string; photo?: string; groupId?: string }[]
      >((resolve, reject) => {
        const request = database
          .transaction("gallery")
          .objectStore("gallery")
          .getAll();
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
      });
    } finally {
      database.close();
    }
  }, galleryDatabase);
}

function button(page: Page, name: string) {
  return page.getByRole("button", { name, exact: true });
}

async function useTestCamera(page: Page) {
  await page.addInitScript(() => {
    localStorage.setItem("zooketch-replica-tutorial-v2", "1");
    const track = { stop() {} };
    Object.defineProperty(navigator, "mediaDevices", {
      configurable: true,
      value: {
        getUserMedia: async () => ({
          getTracks: () => [track],
          getVideoTracks: () => [track],
        }),
      },
    });
    Object.defineProperties(HTMLVideoElement.prototype, {
      srcObject: { configurable: true, set() {}, get: () => null },
      videoWidth: { configurable: true, get: () => 640 },
      videoHeight: { configurable: true, get: () => 480 },
      play: {
        configurable: true,
        value(this: HTMLVideoElement) {
          this.dispatchEvent(new Event("loadeddata"));
          return Promise.resolve();
        },
      },
    });
    const drawImage = CanvasRenderingContext2D.prototype.drawImage;
    CanvasRenderingContext2D.prototype.drawImage = function (
      ...args: Parameters<typeof drawImage>
    ) {
      if (args[0] instanceof HTMLVideoElement) {
        this.fillStyle = "#74bbb0";
        this.fillRect(0, 0, this.canvas.width, this.canvas.height);
        return;
      }
      return drawImage.apply(this, args);
    };
  });
}

async function openCamera(page: Page) {
  await page.goto("./");
  await button(page, "つづきから").click();
  await expect(button(page, "シャッター")).toBeEnabled();
}

test("シャッターを連打しても写真は1件だけ保存される", async ({ page }) => {
  await useTestCamera(page);
  await openCamera(page);
  await button(page, "シャッター").evaluate((element: HTMLButtonElement) => {
    element.click();
    element.click();
    element.click();
  });
  await expect(
    page
      .locator(".replica-album-toast")
      .filter({ hasText: "写真をアルバムに保存したよ！" }),
  ).toBeVisible();
  await expect.poll(async () => (await savedObservations(page)).length).toBe(1);
});

test("候補を繰り返し選び直しても記録は1件で最後の選択が残る", async ({
  page,
}) => {
  await useTestCamera(page);
  await openCamera(page);
  await button(page, "シャッター").click();
  await expect(
    page
      .locator(".replica-album-toast")
      .filter({ hasText: "写真をアルバムに保存したよ！" }),
  ).toBeVisible();
  for (const name of ["キリン", "カバ", "キリン"]) {
    await button(page, "修正").click();
    await button(page, name).click();
  }
  await expect
    .poll(async () => {
      const rows = await savedObservations(page);
      return rows.map((row) => row.groupId);
    })
    .toEqual(["giraffe"]);
});

test("認識未確定や同じ動物の追加撮影でエリア達成数を重複させない", async ({
  page,
}) => {
  await useTestCamera(page);
  await openCamera(page);
  const meter = page.getByRole("progressbar");
  const pickGiraffe = async () => {
    await button(page, "修正").click();
    await button(page, "キリン").click();
    await expect(meter).toHaveAttribute("aria-valuemax", "8");
    await expect(meter).toHaveAttribute("aria-valuenow", "1");
  };

  await button(page, "シャッター").click();
  const unknown = page.getByRole("heading", { name: "このエリアはあと？種類" });
  await expect(unknown).toBeVisible();
  await expect(unknown.locator('ruby[data-reading="しゅるい"]')).toHaveText("種類");
  await expect(page.locator(".replica-area-progress-count")).toHaveText("？/？");
  await expect(meter).not.toHaveAttribute("aria-valuenow", /\d/);
  await pickGiraffe();
  await expect(meter.locator("span")).toHaveAttribute("data-grow", "true");
  await expect
    .poll(async () => (await savedObservations(page))[0]?.groupId)
    .toBe("giraffe");

  await button(page, "撮りなおす").click();
  await button(page, "シャッター").click();
  await expect(unknown).toBeVisible();
  await expect(page.locator(".replica-area-progress-count")).toHaveText("？/？");
  await expect(meter).not.toHaveAttribute("aria-valuenow", /\d/);
  await pickGiraffe();
  await expect(meter.locator("[data-grow]")).toHaveCount(0);
  await expect
    .poll(async () =>
      (await savedObservations(page)).map(({ groupId }) => groupId),
    )
    .toEqual(["giraffe", "giraffe"]);
});

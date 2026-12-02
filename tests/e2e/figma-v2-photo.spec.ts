import type { Locator } from "@playwright/test";
import { taskById } from "../../src/content/tasks";
import { designCardViewport } from "../../src/drawing/viewport";
import {
  drawGiraffeTongue,
  expect,
  expectViewportEdges,
  mockTutorialModels,
  test,
  type Page,
} from "./fixtures";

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
        {
          id: string;
          photo?: string;
          groupId?: string;
          taskId?: string;
          photoLocation?: string;
          sketch?: string;
        }[]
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

test("撮り直した動物にはクリアの次の難易度を出し、写真だけの履歴は数えない", async ({
  page,
}) => {
  await useTestCamera(page, true);
  await page.addInitScript(() =>
    localStorage.setItem(
      "zooketch-observation-preferences-v1",
      JSON.stringify({ difficulty: 1 }),
    ),
  );
  await page.goto("./");
  await button(page, "つづきから").click();
  await button(page, "シャッター").click();
  await expect.poll(async () => (await savedObservations(page)).length).toBe(1);
  await page.evaluate(async (name) => {
    const db = await new Promise<IDBDatabase>((resolve, reject) => {
      const open = indexedDB.open(name);
      open.onsuccess = () => resolve(open.result);
      open.onerror = () => reject(open.error);
    });
    try {
      await new Promise<void>((resolve, reject) => {
        const transaction = db.transaction("gallery", "readwrite");
        const gallery = transaction.objectStore("gallery");
        const record = {
          createdAt: new Date().toISOString(),
          groupId: "giraffe",
        };
        gallery.put({
          ...record,
          groupId: undefined,
          id: "cleared-hoof",
          taskId: "giraffe-hoof",
          sketch: "/replica-assets/giraffe-example.png",
        });
        gallery.put({
          ...record,
          id: "photo-only-horns",
          taskId: "giraffe-horns",
          photo: "/replica-assets/giraffe-example.png",
        });
        transaction.oncomplete = () => resolve();
        transaction.onerror = () => reject(transaction.error);
      });
    } finally {
      db.close();
    }
  }, galleryDatabase);
  async function chooseGiraffe() {
    await button(page, "修正").click();
    await button(page, "キリン").click();
    await button(page, "描いてもらう").click();
  }
  await chooseGiraffe();
  await expect(
    page.getByRole("heading", { name: "キリンの舌を描いてみよう！" }),
  ).toBeVisible();
  await expect(page.getByRole("img", { name: "難易度 2 / 3" })).toBeVisible();
  await drawGiraffeTongue(page);
  await button(page, "できた！").click();
  await button(page, "スケッチの結果を見る").click();
  await expect
    .poll(async () =>
      (await savedObservations(page)).some(
        (record) => record.taskId === "giraffe" && !!record.sketch,
      ),
    )
    .toBe(true);

  await page.reload();
  await button(page, "つづきから").click();
  await button(page, "シャッター").click();
  await chooseGiraffe();
  await expect(
    page.getByRole("heading", { name: "キリンのツノを描いてみよう！" }),
  ).toBeVisible();
  await expect(page.getByRole("img", { name: "難易度 3 / 3" })).toBeVisible();
});

async function descriptionOffset(card: Locator) {
  return card.evaluate((element) => {
    const cardBox = element.getBoundingClientRect();
    const copyBox = element.querySelector(".observation-card-description")!
      .getBoundingClientRect();
    return [copyBox.left - cardBox.left, copyBox.top - cardBox.top];
  });
}

function button(page: Page, name: string) {
  return page.getByRole("button", { name, exact: true });
}

async function useTestCamera(page: Page, completedTutorial: boolean) {
  await page.addInitScript((completed) => {
    if (completed) localStorage.setItem("zooketch-replica-tutorial-v2", "1");
    const track = { stop() {} };
    Object.defineProperty(navigator, "mediaDevices", {
      configurable: true,
      value: {
        getUserMedia: async (constraints: MediaStreamConstraints) => {
          document.documentElement.dataset.cameraRequested =
            JSON.stringify(constraints);
          return { getTracks: () => [track], getVideoTracks: () => [track] };
        },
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
  }, completedTutorial);
}

async function chooseAnimal(page: Page, name: string) {
  await button(page, "修正").click();
  await button(page, name).click();
}

test("写真確認の日付とカレンダーは長い動物名でも同じ位置に留まる", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 740 });
  await useTestCamera(page, true);
  await page.goto("./");
  await button(page, "つづきから").click();
  await button(page, "シャッター").click();
  await expect(page.locator(".replica-album-toast")).toHaveCount(0);
  await page.evaluate(() => document.fonts.ready);

  const metadata = page.locator(".design3-photo-date");
  const calendar = metadata.locator("img").first();
  const date = metadata.locator("time");
  const name = page.locator(".design3-photo-animal h2");
  await expect(date).toBeVisible();
  await expect(metadata).toHaveCSS("row-gap", "2px");

  await chooseAnimal(page, "キリン");
  const progress = page.getByRole("progressbar");
  await expect(progress).toHaveAttribute("aria-valuemax", "8");
  await expect(progress).toHaveAttribute("aria-valuenow", "1");
  await expect(
    page.getByRole("heading", { name: "このエリアはあと7種類！" }),
  ).toBeVisible();
  const fact = page.locator(".design3-photo-fact .zoo-card-summary-line");
  await expect(fact).toHaveText([
    "動物の中でいちばん背が高いです。",
    "長い首で、てきが近づくのを見つけます。",
  ]);
  const before = await Promise.all([
    calendar.boundingBox(),
    date.boundingBox(),
  ]);
  const shortSize = await name.evaluate((node) =>
    parseFloat(getComputedStyle(node).fontSize),
  );

  await button(page, "修正").click();
  const picker = page.locator(".replica-photo-picker");
  await expect(picker).toBeVisible();
  const pickerBox = (await picker.boundingBox())!;
  expect(pickerBox.width).toBeGreaterThan(240);
  expect(pickerBox.x).toBeGreaterThan(0);
  expect(pickerBox.x + pickerBox.width).toBeLessThan(320);
  const searchArea = picker.locator(":scope > :first-child");
  const search = searchArea.getByRole("searchbox", {
    name: "動物の名前で探す",
  });
  await expect(searchArea.locator("svg")).toBeVisible();
  const animals = picker.locator(".replica-photo-picker-area");
  await expect(animals).toHaveCount(7);
  await expect(animals.getByRole("button")).toHaveCount(30);
  await expect(
    animals.getByRole("button", { name: "フラミンゴ", exact: true }),
  ).toHaveCount(1);
  await expect(
    animals.getByRole("button", { name: "ヤギ", exact: true }),
  ).toHaveCount(1);
  await search.fill("シマウマ");
  await expect(animals.getByRole("button")).toHaveCount(0);
  await search.fill("京都の森");
  await expect(animals.getByRole("button")).toHaveCount(3);
  await search.fill("しろてて");
  await expect(picker.getByRole("button")).toHaveCount(1);
  await expect(button(page, "シロテテナガザル")).toHaveCSS(
    "font-weight",
    process.env.VITE_ADOBE_FONTS_KIT_ID ? "600" : "700",
  );
  await expect(button(page, "シロテテナガザル")).toBeDisabled();
  await expect(button(page, "シロテテナガザル")).toHaveCSS("opacity", "0.5");
  await search.fill("ほろほろ");
  await button(page, "ホロホロチョウ").click();
  await expect(picker).toHaveCount(0);
  await expect(button(page, "修正")).toBeFocused();
  await expect(name).toHaveText("ホロホロチョウ");
  await expect(progress).toHaveAttribute("aria-valuemax", "8");
  await expect(progress).toHaveAttribute("aria-valuenow", "1");
  await expect(metadata).toContainText("アフリカの草原");
  const after = await Promise.all([calendar.boundingBox(), date.boundingBox()]);
  const positions = (boxes: typeof before) =>
    boxes.map((box) => box && { x: box.x, y: box.y });
  expect(positions(after)).toEqual(positions(before));
  const longSize = await name.evaluate((node) =>
    parseFloat(getComputedStyle(node).fontSize),
  );
  expect(longSize).toBeLessThan(shortSize);
  const nameBox = (await name.boundingBox())!;
  const editBox = (await button(page, "修正").boundingBox())!;
  expect(nameBox.x + nameBox.width).toBeLessThanOrEqual(editBox.x);
  expect(editBox.x + editBox.width).toBeLessThanOrEqual(after[0]!.x);
});

test("写真は撮影直後に端末へ保存し、スケッチ完了時に同じ位置へ並べる", async ({
  page,
}, testInfo) => {
  await useTestCamera(page, true);
  let uploads = 0;
  await page.route("https://script.google.com/macros/**", (route) => {
    uploads++;
    return route.abort();
  });
  const gallery = button(page, "アルバム");
  const openCamera = async () => {
    const start = button(page, "つづきから");
    await expect(start.or(gallery).first()).toBeVisible();
    if (await start.isVisible()) await start.click();
  };
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("./");
  await openCamera();
  await button(page, "シャッター").click();
  const reviewImage = page.getByRole("img", { name: "撮影した動物の写真" });
  await expect(reviewImage).toBeVisible();
  await expect(reviewImage).toHaveCSS("aspect-ratio", "307 / 348");
  const photoCard = page.locator(".design3-photo-card");
  const flash = () =>
    photoCard.evaluate((card) => {
      const { animationName, backgroundColor, boxShadow, zIndex } =
        getComputedStyle(card, "::after");
      return { animationName, backgroundColor, boxShadow, zIndex };
    });
  const spark = photoCard.locator(".photo-card-sparks i").first();
  await expect(photoCard).toHaveCSS("animation-name", "photo-card-arrive");
  await expect.poll(flash).toMatchObject({
    animationName: "photo-card-flash",
    backgroundColor: "rgba(0, 0, 0, 0)",
    boxShadow: expect.stringMatching(/27px 10px/),
    zIndex: "-2",
  });
  await expect(spark).toHaveCSS("animation-name", "photo-card-spark");
  await expect(spark).toHaveCSS("width", "31px");
  const arrivalTiming = await photoCard.evaluate(async (card) => {
    const animations = card.getAnimations({ subtree: true });
    for (const animation of animations) animation.pause();
    await Promise.all(animations.map((animation) => animation.ready));
    const arrival = animations.find(
      (animation) =>
        animation instanceof CSSAnimation &&
        animation.animationName === "photo-card-arrive",
    )!;
    arrival.currentTime = 0;
    const distant = card.getBoundingClientRect();
    const stop = arrival.effect!.getComputedTiming().endTime;
    arrival.currentTime = stop;
    const final = card.getBoundingClientRect();
    arrival.currentTime = stop * 0.78;
    const peak = card.getBoundingClientRect();
    const firstSpark = card.querySelector(".photo-card-sparks i")!;
    for (const animation of animations) animation.currentTime = stop - 5;
    const approaching = Number(getComputedStyle(card, "::after").opacity);
    const earlySpark = Number(getComputedStyle(firstSpark).opacity);
    for (const animation of animations) animation.currentTime = stop;
    const landed = Number(getComputedStyle(card, "::after").opacity);
    const landSpark = Number(getComputedStyle(firstSpark).opacity);
    return {
      distantScale: distant.width / final.width,
      peakScale: peak.width / final.width,
      aspectRatio: peak.width / peak.height,
      finalRatio: final.width / final.height,
      stop,
      approaching,
      landed,
      earlySpark,
      landSpark,
    };
  });
  expect(arrivalTiming.distantScale).toBeCloseTo(0.32, 2);
  expect(arrivalTiming.peakScale).toBeGreaterThan(1.02);
  expect(arrivalTiming.aspectRatio).toBeCloseTo(arrivalTiming.finalRatio, 5);
  expect(arrivalTiming.stop).toBeLessThan(450);
  expect(arrivalTiming.approaching).toBe(0);
  expect(arrivalTiming.landed).toBeGreaterThan(0.9);
  expect(arrivalTiming.earlySpark).toBe(0);
  expect(arrivalTiming.landSpark).toBeGreaterThan(0.8);
  await page.locator(".design3-photo-review").screenshot({
    path: testInfo.outputPath("photo-card-exterior-flash.png"),
  });
  await photoCard.evaluate((card) => {
    for (const animation of card.getAnimations({ subtree: true }))
      animation.currentTime = 535;
  });
  await page.locator(".design3-photo-review").screenshot({
    path: testInfo.outputPath("photo-card-sparks.png"),
  });
  await expect(page.getByText(/きらりん/)).toHaveCount(0);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect(photoCard).toHaveCSS("animation-name", "none");
  await expect(spark).toBeHidden();
  await expect
    .poll(async () => (await savedObservations(page))[0]?.photo)
    .toMatch(/^data:image\/jpeg/);
  const savedHeading = page.locator(".replica-area-progress h1");
  await expect(savedHeading).toHaveCSS(
    "font-family",
    process.env.VITE_ADOBE_FONTS_KIT_ID
      ? /^"?dnp-shuei-mgothic-std"?[, ]/
      : /^"?Zen Maru Gothic"?[, ]/,
  );
  await expect(savedHeading).toHaveCSS(
    "font-weight",
    process.env.VITE_ADOBE_FONTS_KIT_ID ? "600" : "700",
  );
  await expect(photoCard).toHaveCSS("border-color", "rgb(134, 168, 67)");
  await expect(photoCard).toHaveCSS("background-color", "rgb(244, 247, 239)");
  const editButton = button(page, "修正");
  await expect(editButton.locator(".photo-review-edit-icon")).toBeVisible();
  const editBounds = (await editButton.boundingBox())!;
  expect(editBounds.width).toBeCloseTo(60, 0);
  expect(editBounds.height).toBeCloseTo(44, 0);
  await expect(
    button(page, "撮りなおす").locator(":scope > svg"),
  ).toBeVisible();
  await expect(
    button(page, "描いてもらう").locator(":scope > img"),
  ).toBeVisible();
  const jpeg = (await savedObservations(page))[0].photo!;
  const storedRatio = await page.evaluate(async (source) => {
    const image = new Image();
    image.src = source;
    await image.decode();
    return image.naturalWidth / image.naturalHeight;
  }, jpeg);
  expect(storedRatio).toBe(4 / 5);

  await chooseAnimal(page, "キリン");
  await chooseAnimal(page, "フラミンゴ");
  await expect
    .poll(() => savedObservations(page))
    .toMatchObject([
      { groupId: "kyoto-p-chilensis", taskId: "kyoto-p-chilensis", photoLocation: "京都市動物園" },
    ]);
  expect((await savedObservations(page))[0].sketch).toBeUndefined();

  await page.reload();
  await openCamera();
  await gallery.click();
  await page.getByRole("button", { name: /すべての動物/ }).click();
  const photos = page.getByRole("tab", { name: "写真", exact: true });
  await photos.click();
  await expect(button(page, "フラミンゴの写真を見る")).toHaveCount(0);
  await expect(page.locator(".collection-grid [data-animal-id=kyoto-p-chilensis]"))
    .toHaveClass(/album-silhouette/);
  expect((await savedObservations(page))[0].photo).toMatch(/^data:image\/jpeg/);

  await button(page, "写真を撮る").click();
  await button(page, "シャッター").click();
  await chooseAnimal(page, "キリン");
  const photoNotes = await page
    .locator(".design3-photo-fact .zoo-card-summary-line-text")
    .allTextContents();
  expect(photoNotes).toHaveLength(2);
  const reviewCopy = await descriptionOffset(photoCard);
  const expectMatchingCopy = async (card: Locator) => {
    const copy = await descriptionOffset(card);
    for (const [index, position] of copy.entries())
      expect(Math.abs(position - reviewCopy[index])).toBeLessThan(2);
  };
  await button(page, "描いてもらう").click();
  const preparation = page.locator("[data-screen=easel]");
  await expect(preparation).toHaveAttribute("data-figma-node", "43-1903");
  await expect
    .poll(() =>
      preparation
        .locator(".design3-intro-original")
        .evaluate((image) => (image as HTMLImageElement).currentSrc),
    )
    .toMatch(/\/figma\/entry\/loading\.svg$/);
  await expect(page.locator("[data-screen=challenge]")).toHaveAttribute(
    "data-figma-node",
    "66-8272",
  );
  await expect(page.getByRole("img", { name: /^難易度/ })).toBeVisible();
  await expect(button(page, "描きはじめる")).toHaveCount(0);
  await drawGiraffeTongue(page);
  await button(page, "できた！").click();
  const result = page.locator("[data-screen=result]");
  await expect(result.getByTestId("user-lines")).toBeVisible();
  await expectMatchingCopy(result.locator(".sketch-result-card"));
  await expect(result.getByRole("group", { name: "比較の表示" })).toHaveCount(
    0,
  );
  await expect(
    result.getByRole("button", { name: "描きなおす" }),
  ).toBeEnabled();
  await expect(
    result.getByRole("button", { name: "写真を撮る" }),
  ).toBeEnabled();
  await expect
    .poll(async () =>
      (await savedObservations(page)).find((item) => !!item.sketch),
    )
    .toMatchObject({
      groupId: "giraffe",
      taskId: "giraffe",
      sketch: /^data:image\/png/,
      photo: /^data:image\/jpeg/,
    });

  const completed = (await savedObservations(page)).find(
    (item) => item.sketch,
  )!;
  await page.evaluate(
    async ({ databaseName, sketch }) => {
      const database = await new Promise<IDBDatabase>((resolve, reject) => {
        const request = indexedDB.open(databaseName);
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
      });
      try {
        await new Promise<void>((resolve, reject) => {
          const write = database.transaction("gallery", "readwrite");
          write.objectStore("gallery").put({
            id: "sketch-only",
            createdAt: new Date(Date.now() + 60_000).toISOString(),
            groupId: "goat",
            taskId: "goat",
            animalName: "ヤギ",
            sketch,
          });
          write.oncomplete = () => resolve();
          write.onerror = () => reject(write.error);
        });
      } finally {
        database.close();
      }
    },
    { databaseName: galleryDatabase, sketch: completed.sketch },
  );

  await page.reload();
  await openCamera();
  await gallery.click();
  await page.getByRole("button", { name: /すべての動物/ }).click();
  const slots = page.locator(".collection-grid [data-record-id]");
  const slotIds = () =>
    slots.evaluateAll((elements) =>
      elements.map((element) => element.getAttribute("data-record-id")),
    );
  const giraffeSketch = button(page, "キリンのスケッチを見る");
  await expect(giraffeSketch).toBeVisible();
  expect(await slotIds()).toEqual([completed.id, "sketch-only"]);
  const tile = giraffeSketch.locator(".replica-sketch-image");
  const crop = await tile.evaluate((svg: SVGSVGElement) => {
    const { x, y, width, height } = svg.viewBox.baseVal;
    const image = svg.querySelector("image")!;
    return {
      x,
      y,
      right: x + width,
      bottom: y + height,
      imageHeight: image.height.baseVal.value,
    };
  });
  const authored = designCardViewport(taskById.giraffe.scene)!;
  // The authored tongue crop has a few pixels of paper on the right so
  // the illustration stays flush with the frame on the left.
  expect(crop.x).toBeCloseTo(authored.x, 3);
  expect(crop.right).toBeCloseTo(authored.x + authored.width, 3);
  expect(crop.y).toBeGreaterThanOrEqual(0);
  expect(crop.bottom).toBeLessThanOrEqual(crop.imageHeight);
  await giraffeSketch.click();
  const sketchDetail = page.getByRole("dialog", { name: "キリンのスケッチ" });
  await expect(sketchDetail.locator(".gallery-detail-scroll")).toBeFocused();
  await expectMatchingCopy(sketchDetail.locator(".sketch-result-card"));
  const closeSketch = sketchDetail.getByRole("button", { name: "一覧に戻る" });
  await expect(closeSketch).toHaveCSS("outline-style", "none");
  await closeSketch.focus();
  await expect(closeSketch).toBeFocused();
  await closeSketch.press("Shift");
  await expect(closeSketch).toHaveCSS("outline-color", "rgb(255, 255, 255)");
  await closeSketch.press("Enter");
  await expect(sketchDetail).toHaveCount(0);
  await photos.click();
  await expect(
    page.locator(".collection-grid [data-animal-id=goat]"),
  ).toHaveClass(/album-silhouette/);
  expect(await slotIds()).toContain(completed.id);
  await expect(button(page, "フラミンゴの写真を見る")).toHaveCount(0);
  await button(page, "キリンの写真を見る").click();
  const detail = page.getByRole("dialog", {
    name: "キリンの写真",
    exact: true,
  });
  const detailImage = detail.getByRole("img", { name: "撮影した写真" });
  await expect(detailImage).toBeVisible();
  await expect(detailImage).toHaveCSS("aspect-ratio", "308 / 348");
  await expect(detail.getByRole("heading", { name: "キリン" })).toBeVisible();
  await expect(detail.locator("time")).toHaveAttribute("datetime", /^\d{4}-/);
  await expectMatchingCopy(detail.locator(".replica-gallery-photo-card"));
  await expect(
    detail.getByText("アフリカの草原", { exact: true }),
  ).toBeVisible();
  await expect(
    detail.locator(".replica-gallery-photo-fact .zoo-card-summary-line-text"),
  ).toHaveText(photoNotes);
  await expect(
    detail.locator(".replica-gallery-photo-metadata > div"),
  ).toHaveCSS("row-gap", "2px");
  expect(uploads).toBe(0);
});

for (const tutorial of [false, true]) {
  test(`撮影画面のアイコンの真下にラベルが並ぶ（${tutorial ? "チュートリアル" : "通常"}）`, async ({
    page,
  }) => {
    await mockTutorialModels(page);
    await useTestCamera(page, !tutorial);
    await page.goto("./");
    const steps = tutorial
      ? ["はじめから", "決定！", "こんにちは！", "やってみる！", "撮ってみる！"]
      : ["つづきから"];
    for (const name of steps) await button(page, name).click();
    for (const width of [320, 390, 430]) {
      await page.setViewportSize({ width, height: 820 });
      for (const name of ["アルバム", "せってい"]) {
        const geometry = await button(page, name).evaluate(async (control) => {
          const icon = control.querySelector("img")!;
          await icon.decode();
          await document.fonts.ready;
          const bounds = icon.getBoundingClientRect();
          const range = document.createRange();
          range.selectNodeContents(
            control.querySelector(".camera-side-label")!,
          );
          const text = range.getBoundingClientRect();
          return {
            offset: Math.abs(
              text.x + text.width / 2 - bounds.x - bounds.width / 2,
            ),
            below: text.top >= bounds.bottom,
          };
        });
        expect(geometry.offset, name).toBeLessThanOrEqual(0.5);
        expect(geometry.below, name).toBe(true);
      }
    }
  });
}

test("チュートリアルで未検出なら撮影直後に動物を修正でき、写真を保存する", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 740 });
  await mockTutorialModels(page);
  await useTestCamera(page, false);
  await page.goto("./");
  for (const name of [
    "はじめから",
    "決定！",
    "こんにちは！",
    "やってみる！",
    "撮ってみる！",
  ])
    await button(page, name).click();
  await expect(page.locator("html")).toHaveAttribute(
    "data-camera-requested",
    /"facingMode":{"ideal":"environment"}/,
  );
  await expect(button(page, "アルバム")).toBeDisabled();
  await expect(button(page, "せってい")).toBeDisabled();
  await button(page, "シャッター").click();
  await expect(
    page.getByRole("img", { name: "撮影した動物の写真", exact: true }),
  ).toBeVisible();
  await expect(button(page, "撮りなおす")).toBeEnabled();
  await expect(button(page, "修正")).toBeEnabled();
  await expect(button(page, "描いてもらう")).toBeDisabled();
  await expect(page.locator(".replica-album-toast")).toHaveCount(0);
  const meter = page.getByRole("progressbar");
  await expect(meter).not.toHaveAttribute("aria-valuenow", /\d/);
  await expect(page.locator(".replica-area-progress-count")).toHaveText("？/？");
  await expect(button(page, "描いてもらう")).toHaveCSS("opacity", "0.25");
  await expect(
    button(page, "描いてもらう").locator(".pitsune-cta-icon"),
  ).toHaveCSS("opacity", "1");
  await expect(
    button(page, "描いてもらう").locator(".pitsune-cta-icon"),
  ).toHaveAttribute("src", /\/figma\/entry\/sketch-confirm\.svg$/);
  await expect(page.locator(".replica-recognition-status")).toHaveCount(0);
  const prompt = page.locator(
    ".design3-photo-card .replica-photo-selection-prompt",
  );
  const promptLine = prompt.locator(".zoo-card-summary-line-text");
  await expect(promptLine).toHaveText(
    "写真を見て、動物の名前を選んでください。",
  );
  await expect(promptLine).toHaveCSS("white-space", "nowrap");
  await expect
    .poll(() =>
      promptLine.evaluate((line) => {
        const text = line.getBoundingClientRect();
        const area = line.closest("p")!.getBoundingClientRect();
        return (
          Math.abs(text.left + text.width / 2 - (area.left + area.width / 2)) <
            1 &&
          Math.abs(text.top + text.height / 2 - (area.top + area.height / 2)) <
            1 &&
          text.width <= area.width + 0.5
        );
      }),
    )
    .toBe(true);
  await chooseAnimal(page, "キリン");
  await expect(meter).toHaveAttribute("aria-valuenow", "1");
  await expect(meter).toHaveAttribute("aria-valuemax", "8");
  await expect(prompt).toHaveCount(0);
  await expect
    .poll(() => savedObservations(page))
    .toMatchObject([
      {
        groupId: "giraffe",
        taskId: "giraffe-hoof",
        photo: /^data:image\/jpeg/,
      },
    ]);
  await expect(page.locator("[data-screen=review]")).toBeVisible();
  await expect(button(page, "描いてもらう")).toBeEnabled();
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await button(page, "描いてもらう").click();
  const toast = page.getByRole("status").filter({ hasText: "写真をアルバムに保存したよ！" });
  await expect(toast).toBeVisible();
  const motion = await toast.evaluate(async (element) => {
    const animation = element.getAnimations()[0];
    animation.pause();
    await animation.ready;
    const sample = (time: number) => {
      animation.currentTime = time;
      return element.getBoundingClientRect().top;
    };
    const positions = [330, 520, 2418, 2550].map(sample);
    animation.currentTime = 0;
    animation.play();
    return positions;
  });
  expect(motion[0]).toBeLessThan(motion[1] - 1);
  expect(motion[1]).toBeLessThanOrEqual(20);
  expect(motion[2]).toBeCloseTo(motion[1], 0);
  expect(motion[3]).toBeLessThan(motion[2] - 40);
  await button(page, "描いてみる！").click();
  await expect(page.locator("[data-screen=challenge]")).toBeVisible();
  await expect(toast).toBeVisible();
  await expectViewportEdges(page, "rgb(249, 168, 70)", "rgb(249, 168, 70)");
  await expect(toast).toBeVisible();
  await expect(toast).toHaveCount(0);
});

test("撮影後の写真カードは修正できる4種の説明を小型画面でも二行に収める", async ({
  page,
}) => {
  test.setTimeout(60_000);
  await page.setViewportSize({ width: 320, height: 740 });
  await useTestCamera(page, true);
  await page.goto("./");
  await button(page, "つづきから").click();
  await button(page, "シャッター").click();
  const facts = page.locator(".design3-photo-fact .zoo-card-summary-line-text");
  for (const name of ["キリン", "フラミンゴ", "ホオアカトキ", "ホロホロチョウ"]) {
    await chooseAnimal(page, name);
    await expect(facts, name).toHaveCount(2);
    await expect(facts.nth(0), name).toHaveText(/(?:です|ます)。$/);
    await expect(facts.nth(1), name).toHaveText(/(?:です|ます)。$/);
    await expect
      .poll(
        () =>
          facts.evaluateAll((lines) =>
            lines.flatMap((text) => {
              const overflow =
                text.getBoundingClientRect().right -
                text.parentElement!.getBoundingClientRect().right;
              const { whiteSpace } = getComputedStyle(text);
              return whiteSpace === "nowrap" && overflow <= 0.5
                ? []
                : [{ text: text.textContent, overflow, whiteSpace }];
            }),
          ),
        { message: name },
      )
      .toEqual([]);
  }
});

test("カメラ権限が得られなくても下部の追加ボタンを使わず動物選択へ進める", async ({
  page,
}) => {
  await page.addInitScript(() => {
    localStorage.setItem("zooketch-replica-tutorial-v2", "1");
    Object.defineProperty(navigator, "mediaDevices", {
      configurable: true,
      value: {
        getUserMedia: async () => {
          throw new DOMException("Denied", "NotAllowedError");
        },
      },
    });
  });
  await page.goto("./");
  await button(page, "つづきから").click();
  await expect(page.getByText(/シャッターで動物を選べます/)).toBeVisible();
  await expect(page.locator(".replica-camera-alternatives")).toHaveCount(0);
  await button(page, "シャッター").click();
  await expect(page.locator("[data-screen=review]")).toBeVisible();
  await expect(button(page, "描いてもらう")).toBeDisabled();
});

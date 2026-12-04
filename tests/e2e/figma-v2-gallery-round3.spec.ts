import { allAreaAnimalIds, zooAreas } from "../../src/content/zooAreas";
import { taskById } from "../../src/content/tasks";
import { expect, expectViewportEdges, test, type Page } from "./fixtures";

const button = (page: Page, name: string) =>
  page.getByRole("button", { name, exact: true });

test.beforeEach(async ({ page }) => {
  await page.clock.setFixedTime(new Date("2026-12-06T12:00:00+09:00"));
});

test("空き枠に読み込み中の色と動きを出し、読み込み後にシルエットを表示する", async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem("zooketch-replica-tutorial-v2", "1");
    const ready = new Promise<void>((resolve) =>
      window.addEventListener("test:album-ready", () => resolve(), { once: true }),
    );
    const open = IDBFactory.prototype.open;
    IDBFactory.prototype.open = function (name, version?) {
      const request = open.call(this, name, version);
      if (name === "zooketch-figma-replica") {
        Object.defineProperty(request, "onsuccess", {
          set(listener: (event: Event) => void) {
            request.addEventListener("success", (event) => {
              void ready.then(() => listener.call(request, event));
            }, { once: true });
          },
        });
      }
      return request;
    };
  });
  let releaseSilhouette!: () => void;
  const loading = new Promise<void>((resolve) => { releaseSilhouette = resolve; });
  await page.route("**/illustrations/album/giraffe.svg", async (route) => {
    await loading;
    await route.continue();
  });
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("./");
  await button(page, "つづきから").click();
  await button(page, "アルバム").click();
  const overview = page.locator(".album-overview");
  await expect(overview).toHaveAttribute("aria-busy", "true");
  await expect(overview.locator(".album-overview-loading-line").first())
    .toHaveCSS("animation-name", "album-thumbnail-loading");
  await button(page, "アフリカの草原").click();
  const slot = page.locator('.album-silhouette[data-animal-id="giraffe"]');
  try {
    await expect(slot).toHaveCSS("background-color", "rgb(247, 240, 229)");
    await expect(slot).toHaveCSS("animation-name", "album-thumbnail-loading");
    await expect(slot.locator("img")).toHaveCSS("visibility", "hidden");
  } finally {
    await page.evaluate(() => window.dispatchEvent(new Event("test:album-ready")));
    releaseSilhouette();
  }
  await expect(slot.locator("img")).toBeVisible();
  await expect(slot).not.toHaveAttribute("data-thumbnail-loading");
  await expect(page.getByRole("tabpanel")).not.toHaveAttribute("aria-busy");
});

async function savedGallery(page: Page, oldPaper = false, completed = false) {
  await page.addInitScript(() => {
    localStorage.setItem("zooketch-replica-tutorial-v2", "1");
    localStorage.setItem("zooketch-survey-request-v1", "1");
    Object.defineProperty(navigator, "mediaDevices", {
      value: {
        getUserMedia: async () => {
          throw new DOMException(
            "Camera blocked for this test",
            "NotAllowedError",
          );
        },
      },
    });
  });
  await page.goto("./");
  const seed = {
    oldPaper,
    otherAnimals: completed ? allAreaAnimalIds.filter((id) => id !== "giraffe") : [],
    region: taskById.giraffe.scene.regions[0],
  };
  await page.evaluate(async ({ oldPaper, otherAnimals, region }) => {
    const image = new URL("replica-assets/giraffe-example.png", location.href)
      .href;
    const blob = await (await fetch(image)).blob();
    const photo = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result));
      reader.onerror = () => reject(reader.error);
      reader.readAsDataURL(blob);
    });
    const sketchWithPaper = (color: string) => {
      const canvas = document.createElement("canvas");
      canvas.width = canvas.height = 600;
      const context = canvas.getContext("2d")!;
      context.fillStyle = color;
      context.fillRect(0, 0, 600, 600);
      context.fillStyle = color === "#fffef8" ? "#faf7ec" : "#fffef8";
      context.fillRect(
        region.x * 600,
        region.y * 600,
        region.width * 600,
        region.height * 600,
      );
      context.fillStyle = "#115599";
      context.fillRect(170, 175, 50, 75);
      return canvas.toDataURL();
    };
    const sketchImages = oldPaper
      ? ["#faf7ec", "#fffef8"].map(sketchWithPaper)
      : [image];
    const database = await new Promise<IDBDatabase>((resolve, reject) => {
      const request = indexedDB.open("zooketch-figma-replica", 2);
      request.onupgradeneeded = () => {
        const db = request.result;
        db.createObjectStore("gallery", { keyPath: "id" });
        db.createObjectStore("shareOutbox", { keyPath: "id" }).createIndex(
          "queueState",
          ["queue", "state"],
        );
      };
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
    try {
      await new Promise<void>((resolve, reject) => {
        const transaction = database.transaction("gallery", "readwrite");
        const store = transaction.objectStore("gallery");
        for (let i = 0; i < 14; i++) {
          store.put({
            id: `gallery-round3-${i}`,
            createdAt: new Date(Date.UTC(2026, 10, 20, i)).toISOString(),
            photo,
            sketch: sketchImages[i % sketchImages.length],
            groupId: "giraffe",
            taskId: "giraffe",
            animalName: i === 13 ? "アミメキリン" : "キリン",
            strokes: [
              [
                { x: 335, y: 299 },
                { x: 418, y: 346 },
                { x: 506, y: 314 },
              ],
            ],
            strokeStyles: [{ color: "#115599", width: 9 }],
          });
        }
        for (const groupId of otherAnimals) {
          store.put({
            id: `completed-${groupId}`,
            groupId,
            createdAt: new Date(Date.UTC(2026, 10, 20)).toISOString(),
            photo,
            sketch: image,
          });
        }
        transaction.oncomplete = () => resolve();
        transaction.onerror = () => reject(transaction.error);
      });
    } finally {
      database.close();
    }
  }, seed);
  await button(page, "つづきから").click();
  await button(page, "アルバム").click();
  await expect(
    page.getByRole("heading", { name: "マイアルバム" }),
  ).toBeVisible();
  await button(page, "アフリカの草原").click();
  await expect(
    page.getByRole("button", {
      name: /キリンのスケッチを見る/,
      includeHidden: completed,
    }),
  ).toHaveCount(14);
}

test("アルバムのタブを固定し、写真とスケッチの枠を揃える", async ({ page }) => {
  await savedGallery(page);
  await expect(page.locator('[data-figma-node="951-9662"]')).toHaveCount(0);
  const header = page.locator(".replica-gallery .gallery-header");
  await expect(header).toHaveCSS("height", "76px");
  const headerBounds = (await header.boundingBox())!;
  const heading = (await header.getByRole("heading").boundingBox())!;
  expect(heading.y + heading.height / 2).toBeCloseTo(
    headerBounds.y + headerBounds.height / 2,
    0,
  );
  const tabs = page.getByRole("tablist");
  const tabTop = (await tabs.boundingBox())!.y;
  const panel = page.getByRole("tabpanel");
  const firstSketch = panel.locator(".collection-card").first();
  const sketchSize = (await firstSketch.boundingBox())!;
  const initialRole = await firstSketch.getAttribute("data-record-id");

  await panel.evaluate((element) => {
    element.scrollTop = 280;
  });
  expect(await panel.evaluate((element) => element.scrollTop)).toBeGreaterThan(
    0,
  );
  expect((await tabs.boundingBox())!.y).toBeCloseTo(tabTop, 0);
  const scrolledPosition = (await firstSketch.boundingBox())!;
  await page.getByRole("tab", { name: "写真", exact: true }).click();
  const firstPhoto = page
    .getByRole("tabpanel")
    .locator(".collection-card")
    .first();
  const photoSize = (await firstPhoto.boundingBox())!;
  expect(await firstPhoto.getAttribute("data-record-id")).toBe(initialRole);
  expect(photoSize.width).toBeCloseTo(sketchSize.width, 0);
  expect(photoSize.height).toBeCloseTo(sketchSize.height, 0);
  expect(photoSize.x).toBeCloseTo(scrolledPosition.x, 0);
  expect(photoSize.y).toBeCloseTo(scrolledPosition.y, 0);
  expect(await page.evaluate(() => window.scrollY)).toBe(0);

  await button(page, "マイアルバムに戻る").click();
  await button(page, "せってい").click();
  const settings = page.getByRole("dialog", { name: "せってい" });
  await expect(settings).toBeVisible();
  await button(page, "端末に保存 ON").click();
  await expect(button(page, "端末に保存 OFF")).toHaveAttribute(
    "aria-pressed",
    "false",
  );
  await settings.getByRole("button", { name: "設定を閉じる", exact: true }).click();
  await expect(button(page, "せってい")).toBeFocused();
  await button(page, "アフリカの草原").click();
  await page.getByRole("tab", { name: "写真", exact: true }).click();
  await button(page, "アミメキリンの写真を見る").click();
  await expect(
    page.getByRole("dialog", { name: "アミメキリンの写真" }),
  ).toBeVisible();
  await expect(button(page, "保存")).toHaveCount(0);
  await page.keyboard.press("Escape");
  await button(page, "マイアルバムに戻る").click();
  await button(page, "体験に戻る").click();
  await expect(button(page, "シャッター")).toBeVisible();
});

test("アルバムの場所別進捗を重複で増やさず、左右スワイプで写真を表示する", async ({
  page,
}) => {
  await savedGallery(page);
  const album = page.locator(".replica-gallery");
  const panel = page.getByRole("tabpanel");
  await expect(album.locator(".album-count")).toHaveText("1/8");
  const slots = panel.locator(".collection-grid > *");
  await expect(slots).toHaveCount(21);
  await expect(slots.first()).toHaveAttribute(
    "data-record-id",
    "gallery-round3-13",
  );
  await expect(slots.nth(1)).toHaveAttribute(
    "data-record-id",
    "gallery-round3-12",
  );
  const [newer, older] = await Promise.all([
    slots.first().boundingBox(),
    slots.nth(1).boundingBox(),
  ]);
  expect(newer!.x).toBeLessThan(older!.x);
  expect(newer!.y).toBeCloseTo(older!.y, 0);
  await expect(slots.nth(14)).toHaveAttribute("data-animal-id", "hippo");
  await expect(slots.nth(14).locator("img")).toHaveAttribute(
    "src",
    /\/hippo\.svg$/,
  );
  const swipe = async (start: number, end: number, dy = 1) => {
    const common = { pointerId: 1, isPrimary: true, pointerType: "touch" };
    await panel.dispatchEvent("pointerdown", {
      ...common,
      clientX: start,
      clientY: 300,
    });
    await panel.dispatchEvent("pointerup", {
      ...common,
      clientX: end,
      clientY: 300 + dy,
    });
  };
  await swipe(290, 80);
  await expect(page.getByRole("tab", { name: "写真" })).toHaveAttribute(
    "aria-selected",
    "true",
  );
  await expect(album.locator(".gallery-tabs")).toHaveAttribute(
    "data-active-tab",
    "photo",
  );
  await expect(album.locator(".album-count")).toHaveText("1/8");
  await swipe(70, 210, 200);
  await expect(page.getByRole("tab", { name: "写真" })).toHaveAttribute(
    "aria-selected",
    "true",
  );
  await swipe(80, 290);
  await expect(page.getByRole("tab", { name: "スケッチ" })).toHaveAttribute(
    "aria-selected",
    "true",
  );
  await button(page, "マイアルバムに戻る").click();
  await expect(button(page, "アフリカの草原")).toBeFocused();
  await expect(button(page, "すべての動物")).toHaveAccessibleDescription(
    /1\/30.*29/s,
  );
  const areaButton = button(page, "アフリカの草原");
  await expect(areaButton.locator("svg")).toHaveAttribute("stroke-width", "2.8");
  expect(await areaButton.locator(".album-overview-meta").evaluate(
    (meta) => parseFloat(getComputedStyle(meta).fontSize),
  )).toBeGreaterThan(12.5);
  const originalViewport = page.viewportSize()!;
  await page.setViewportSize({ width: 402, height: 730 });
  const overview = album.locator(".album-overview");
  await overview.evaluate((list) => { list.scrollTop = list.scrollHeight; });
  const [lastArea, camera] = await Promise.all([
    button(page, "おとぎの国").boundingBox(),
    button(page, "写真を撮る").boundingBox(),
  ]);
  expect(lastArea!.y + lastArea!.height).toBeLessThan(camera!.y);
  await page.setViewportSize(originalViewport);
  await button(page, "ネコのこみち").click();
  await expect(panel.locator(".gallery-slot")).toHaveCount(3);
  await expect(album.locator(".album-count")).toHaveText("0/3");
});

test("描いた範囲を含めて保存済みスケッチの紙色を白にする", async ({ page }) => {
  await savedGallery(page, true);
  const previews = page
    .getByRole("tabpanel")
    .locator(".collection-card .replica-sketch-image");
  for (const index of [0, 1]) {
    const preview = previews.nth(index);
    const featureCenter = await preview.evaluate((element, region) => {
      const view = (element as SVGSVGElement).viewBox.baseVal;
      return [
        ((region.x + region.width / 2) * 600 - view.x) / view.width,
        ((region.y + region.height / 2) * 600 - view.y) / view.height,
      ];
    }, taskById.giraffe.scene.regions[0]);
    const screenshot = await preview.screenshot({ animations: "disabled" });
    const colors = await page.evaluate(
      async ({ png, featureCenter }) => {
        const bitmap = new Image();
        bitmap.src = `data:image/png;base64,${png}`;
        await bitmap.decode();
        const canvas = document.createElement("canvas");
        canvas.width = bitmap.width;
        canvas.height = bitmap.height;
        const context = canvas.getContext("2d")!;
        context.drawImage(bitmap, 0, 0);
        return [[0.2, 0.15], [0.2, 0.38], featureCenter].map(([x, y]) =>
          [
            ...context.getImageData(x * canvas.width, y * canvas.height, 1, 1)
              .data,
          ].slice(0, 3),
        );
      },
      { png: screenshot.toString("base64"), featureCenter },
    );
    expect(colors[0]).toEqual([255, 255, 255]);
    expect(colors[2]).toEqual([255, 255, 255]);
    // WebKit can round colors of rendered SVG filter layers.
    colors[1].forEach((value, channel) =>
      expect(Math.abs(value - [17, 85, 153][channel])).toBeLessThanOrEqual(4),
    );
  }
});

test("未表示の写真とスケッチは初回に光り、再び表示しても光らない", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await savedGallery(page);
  const cards = page.getByRole("tabpanel").locator(".collection-card");
  await expect(cards.first()).toHaveAttribute("data-photo-sparkle", "true");
  await page.getByRole("tab", { name: "写真", exact: true }).click();
  const first = cards.first();
  const last = cards.last();
  await expect(first).toHaveAttribute("data-photo-sparkle", "true");
  await expect(last).not.toHaveAttribute("data-photo-sparkle", "true");
  for (const card of [first, last]) {
    await card.scrollIntoViewIfNeeded();
    await expect(card).toHaveAttribute("data-photo-sparkle", "true");
    expect(
      await card
        .locator("button")
        .evaluate(
          (button) => getComputedStyle(button, "::after").animationName,
        ),
    ).toBe("gallery-photo-shine");
  }
  await page.getByRole("tab", { name: "スケッチ", exact: true }).click();
  await first.scrollIntoViewIfNeeded();
  await expect(first).not.toHaveAttribute("data-photo-sparkle", "true");
  await page.getByRole("tab", { name: "写真", exact: true }).click();
  await last.scrollIntoViewIfNeeded();
  await expect(last).not.toHaveAttribute("data-photo-sparkle", "true");
  await expect.poll(() => page.evaluate(() =>
    JSON.parse(localStorage.getItem("zooketch-album-seen-v1") ?? "[]"),
  )).toEqual(expect.arrayContaining(["sketch:gallery-round3-13", "photo:gallery-round3-0"]));
});

test("完了したエリアと全30種をピツネと紙吹雪でお祝いする", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await savedGallery(page, false, true);
  const confetti = page.locator("canvas.album-confetti");
  const expectBothSides = () =>
    expect.poll(() => confetti.evaluate((element) => {
      const canvas = element as HTMLCanvasElement;
      const { width, height } = canvas;
      if (width <= 1 || height <= 1) return false;
      const pixels = canvas.getContext("2d")!.getImageData(
        0,
        Math.floor(height * 0.34),
        width,
        Math.floor(height * 0.49),
      ).data;
      let left = 0;
      let right = 0;
      for (let i = 3; i < pixels.length; i += 4) {
        if (pixels[i] < 140) continue;
        const x = Math.floor(i / 4) % width;
        if (x < width / 4) left++;
        if (x > width * 3 / 4) right++;
        if (left > 50 && right > 50) return true;
      }
      return false;
    })).toBe(true);

  await expect(page.locator(".album-count")).toHaveText("8/8");
  const congratulations = page
    .getByRole("status")
    .filter({ hasText: "コンプリートおめでとう！" });
  await expect(congratulations).toBeVisible();
  await expect(congratulations).toHaveAttribute("data-figma-node", "951-9662");
  await expect(congratulations).toContainText("アフリカの草原");
  const mascot = congratulations.locator(".design3-celebration-mascot");
  await expect(mascot.locator("img")).toHaveCount(3);
  for (const stars of await mascot.locator(".photo-celebration-stars").all()) {
    await expect(stars).toHaveCSS("animation-name", "sketch-stars-twinkle");
    await expect(stars).toHaveCSS("animation-duration", "0.87s");
    await expect(stars).toHaveCSS("animation-delay", "0.1s");
  }
  const viewport = page.viewportSize()!;
  await page.setViewportSize({ width: viewport.width, height: 440 });
  const bounds = await mascot.boundingBox();
  expect(bounds!.width).toBeCloseTo(viewport.width * 0.8782, 0);
  await page.setViewportSize(viewport);
  await expectBothSides();
  await expect(button(page, "つぎへ")).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(
    page.getByRole("heading", { name: "アフリカの草原" }),
  ).toBeFocused();
  await button(page, "マイアルバムに戻る").click();
  await expect(confetti).toHaveCount(0);
  await expect(congratulations).toHaveCount(0);
  await button(page, "すべての動物").click();
  await expect(page.locator(".album-count")).toHaveText("30/30");
  await expect(congratulations).toContainText("すべての動物");
  await expectBothSides();
  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect(confetti).toBeHidden();
  await expect(congratulations).toBeVisible();
  await button(page, "つぎへ").click();
  await button(page, "マイアルバムに戻る").click();
  await button(page, "ネコのこみち").click();
  await expect(page.locator(".album-count")).toHaveText("3/3");
  await expect(congratulations).toContainText("ネコのこみち");
  await expect(confetti).toBeHidden();
});

test("同じ記録の写真とスケッチを1回の操作で共有し、非対応環境では保存できる", async ({
  page,
}) => {
  await savedGallery(page);
  await button(page, "アミメキリンのスケッチを見る").click();
  const sketch = page.getByRole("dialog", { name: "アミメキリンのスケッチ" });
  const title = sketch.getByRole("heading", {
    name: "キリンの舌",
    exact: true,
  });
  await expect(title.locator(":scope > span")).toHaveText("キリンの舌");
  const difficulty = sketch.getByRole("img", { name: "難易度 1 / 3" });
  const titleBounds = (await title.boundingBox())!;
  const difficultyBounds = (await difficulty.boundingBox())!;
  expect(titleBounds.x + titleBounds.width).toBeLessThan(difficultyBounds.x);
  expect(titleBounds.y + titleBounds.height / 2).toBeCloseTo(
    difficultyBounds.y + difficultyBounds.height / 2,
    0,
  );
  await expect(sketch.locator(".zoo-card-summary-line").first()).toHaveCSS(
    "font-weight",
    process.env.VITE_ADOBE_FONTS_KIT_ID ? "600" : "700",
  );
  const line = sketch.getByTestId("user-lines").locator('[stroke="#115599"]');
  expect(await line.count()).toBeGreaterThan(0);
  const priorMotion = await sketch
    .getByTestId("giraffe-leaf-bite")
    .elementHandle();
  await sketch
    .getByRole("button", { name: "スケッチの動きをもう一度見る" })
    .click();
  await expect(sketch.getByTestId("giraffe-leaf-bite")).toBeAttached();
  expect(await priorMotion!.evaluate((element) => element.isConnected)).toBe(
    false,
  );
  await expect(sketch.locator(".replay-line")).toHaveCount(0);
  const sketchSize = (await sketch.locator(".comparison-stage").boundingBox())!;
  const closePosition = (detail: typeof sketch) =>
    detail.getByRole("button", { name: "一覧に戻る" }).boundingBox();
  const save = (detail: typeof sketch) =>
    detail.getByRole("button", { name: "保存", exact: true });
  async function checkDetailControls(
    detail: typeof sketch,
    cardSelector: string,
    switchWidth: number,
  ) {
    const card = (await detail.locator(cardSelector).boundingBox())!;
    const switchLabel = detail.locator(".gallery-card-switch-label");
    const label = (await switchLabel.boundingBox())!;
    const close = detail.getByRole("button", { name: "一覧に戻る" });
    const closeGlyph = (await close.locator(".gallery-mark").boundingBox())!;
    expect(label.width).toBeCloseTo(switchWidth, 0);
    expect(label.height).toBeCloseTo(35, 0);
    expect(card.y - label.y - label.height).toBeGreaterThan(10);
    expect(card.y - label.y - label.height).toBeLessThan(20);
    expect(card.x + card.width - label.x - label.width).toBeCloseTo(0, 0);
    expect(closeGlyph.x - card.x).toBeLessThan(12);
    expect(closeGlyph.width).toBeCloseTo(30, 0);
    await expect(save(detail).locator("svg")).toHaveCSS("width", "31px");
    const controls = [
      close,
      save(detail),
      detail.locator(".gallery-card-switch"),
    ];
    const bounds = await Promise.all(
      controls.map((control) => control.boundingBox()),
    );
    for (const box of bounds) {
      expect(box!.width).toBeGreaterThanOrEqual(48);
      expect(box!.height).toBeGreaterThanOrEqual(48);
    }
    expect(bounds[0]!.x + bounds[0]!.width).toBeLessThanOrEqual(bounds[1]!.x);
    expect(bounds[1]!.x + bounds[1]!.width).toBeLessThanOrEqual(bounds[2]!.x);
  }
  await checkDetailControls(sketch, ".sketch-result-card", 138);
  const sketchCard = await sketch.locator(".sketch-result-card").boundingBox();
  const sketchTitle = (await sketch.locator(".sketch-result-card-heading h2").boundingBox())!;
  const initialClosePosition = await closePosition(sketch);
  await page.evaluate(() => {
    Object.defineProperty(navigator, "canShare", {
      configurable: true,
      value: (data: ShareData) => data.files?.length === 1,
    });
    Object.defineProperty(navigator, "share", {
      configurable: true,
      value: async (data: ShareData) => {
        const file = data.files?.[0];
        if (file?.type === "image/png") {
          const bytes = new DataView(await file.arrayBuffer());
          document.documentElement.dataset.galleryImageSize =
            `${bytes.getUint32(16)}x${bytes.getUint32(20)}`;
        }
        document.documentElement.dataset.galleryNativeShare = [
          file?.name,
          file?.type,
          navigator.userActivation?.isActive ?? "unavailable",
        ].join("|");
      },
    });
  });
  await save(sketch).click();
  await expect(page.locator("html")).toHaveAttribute(
    "data-gallery-native-share",
    /^ズーケッチ-アミメキリン-スケッチ\.png\|image\/png\|(true|unavailable)$/,
  );
  const [savedWidth, savedHeight] = (
    await page.locator("html").getAttribute("data-gallery-image-size")
  )!.split("x").map(Number);
  expect(savedWidth).toBeLessThan(387);
  expect(savedHeight).toBeLessThan(516);
  expect(savedWidth / savedHeight).toBeCloseTo(308 / 348, 2);

  await sketch.getByRole("button", { name: "写真を見る", exact: true }).click();
  const photo = page.getByRole("dialog", { name: "アミメキリンの写真" });
  await checkDetailControls(photo, ".replica-gallery-photo-card", 160);
  const photoCard = (await photo
    .locator(".replica-gallery-photo-card")
    .boundingBox())!;
  expect(photoCard.x).toBeCloseTo(sketchCard!.x, 1);
  expect(photoCard.y).toBeCloseTo(sketchCard!.y, 1);
  expect(photoCard.width).toBeCloseTo(sketchCard!.width, 1);
  const photoTitle = (await photo.locator(".replica-gallery-photo-metadata h2").boundingBox())!;
  expect(Math.abs(photoTitle.y - sketchTitle.y)).toBeLessThan(1);
  expect(sketchCard!.height / sketchCard!.width).toBeCloseTo(498.5 / 346.5, 2);
  expect(await closePosition(photo)).toEqual(initialClosePosition);
  await expect(photo.locator(".zoo-card-summary-line").first()).toHaveCSS(
    "font-weight",
    process.env.VITE_ADOBE_FONTS_KIT_ID ? "600" : "700",
  );
  const photoSize = (await photo
    .locator(".replica-gallery-photo-preview")
    .boundingBox())!;
  expect(photoSize.width / photoSize.height).toBeCloseTo(308 / 348, 2);
  expect(sketchSize.width / sketchSize.height).toBeCloseTo(308 / 348, 2);
  await expect(photo.locator(".replica-gallery-photo-metadata")).toContainText(
    "アフリカの草原",
  );
  await save(photo).click();
  await expect(page.locator("html")).toHaveAttribute(
    "data-gallery-native-share",
    /^zooketch-photo-2026-11-20\.png\|image\/png\|(true|unavailable)$/,
  );
  await expect(page.locator("html")).toHaveAttribute("data-gallery-image-size", "387x516");
  await page.evaluate(() => {
    Object.defineProperty(navigator, "canShare", { value: () => false });
  });
  const [original] = await Promise.all([
    page.waitForEvent("download"),
    save(photo).click(),
  ]);
  expect(original.suggestedFilename()).toBe("zooketch-photo-2026-11-20.png");
  await page.setViewportSize({ width: 320, height: 568 });
  await checkDetailControls(photo, ".replica-gallery-photo-card", 160);
  const narrowClosePosition = await closePosition(photo);
  await photo
    .getByRole("button", { name: "スケッチを見る", exact: true })
    .click();
  await expect(sketch.getByTestId("giraffe-leaf-bite")).toBeAttached();
  await checkDetailControls(sketch, ".sketch-result-card", 138);
  expect(await closePosition(sketch)).toEqual(narrowClosePosition);
  await sketch.getByRole("button", { name: "一覧に戻る" }).click();
  await expect(sketch).toBeHidden();
});

test("ギャラリーの一覧と詳細でカードを立体的に切り替える", async ({ page }) => {
  await savedGallery(page);
  await expect(page.locator('meta[name="theme-color"]')).toHaveAttribute("content", "#f9a846");
  await expect(page.locator("html")).toHaveCSS("background-color", "rgb(249, 168, 70)");
  await expect(page.locator("body")).toHaveCSS("background-color", "rgb(255, 250, 240)");
  await expect(page.locator("body")).toHaveCSS(
    "background-image",
    /linear-gradient\(rgb\(249, 168, 70\).*rgb\(255, 250, 240\)/,
  );
  await page.emulateMedia({ reducedMotion: "no-preference" });
  const collection = page.locator('[data-album-view="collection"]');
  await expect(collection).toHaveCSS(
    "animation-name", "album-slide-in",
  );
  await expect(page.locator(".replica-gallery-panel .collection-grid")).toHaveCSS("animation-name", "none");
  await collection.evaluate((section) =>
    Promise.all(section.getAnimations().map((animation) => animation.finished)),
  );
  await collection.evaluate((section) => {
    const observer = new MutationObserver((changes) => {
      for (const { target } of changes) {
        if (!(target instanceof HTMLDialogElement) ||
            !target.hasAttribute("data-album-entering")) continue;
        const metadata = target.querySelector(
          ".sketch-result-card-footer, .replica-gallery-photo-metadata",
        );
        const kind = target.classList.contains("replica-gallery-detail--photo")
          ? "photo"
          : "sketch";
        section.setAttribute(
          `data-entering-${kind}-text`,
          metadata ? getComputedStyle(metadata).opacity : "missing",
        );
      }
    });
    observer.observe(section, {
      subtree: true,
      attributes: true,
      attributeFilter: ["data-album-entering"],
    });
  });
  const tile = button(page, "アミメキリンのスケッチを見る");
  const tileBounds = (await tile.boundingBox())!;
  await page.mouse.move(tileBounds.x + tileBounds.width / 2, tileBounds.y + tileBounds.height / 2);
  await page.mouse.down();
  await expect(tile.locator("..")).toHaveCSS("scale", "0.975");
  await expect(tile).toHaveCSS("scale", "none");
  await page.mouse.up();
  const openedSketch = page.getByRole("dialog", { name: "アミメキリンのスケッチ" });
  await expect(collection).toHaveAttribute("data-entering-sketch-text", "1");
  await openedSketch.getByRole("button", { name: "一覧に戻る" }).click();
  await page.getByRole("tab", { name: "写真", exact: true }).click();
  await expect(
    page.getByRole("tabpanel").locator(".collection-open").first(),
  ).toHaveCSS("animation-name", "gallery-card-turn");
  await button(page, "アミメキリンの写真を見る").click();
  const photo = page.getByRole("dialog", { name: "アミメキリンの写真" });
  await expect(collection).toHaveAttribute("data-entering-photo-text", "1");
  await expect(photo).not.toHaveAttribute("data-album-entering");
  const tilt = photo.locator(".album-card-tilt");
  const bounds = (await tilt.boundingBox())!;
  await page.mouse.move(
    bounds.x + bounds.width * 0.25,
    bounds.y + bounds.height * 0.25,
  );
  await page.mouse.down();
  expect(
    await tilt.evaluate((card) =>
      card.style.getPropertyValue("--album-card-x"),
    ),
  ).not.toBe("");
  await page.mouse.up();
  expect(
    await tilt.evaluate((card) =>
      card.style.getPropertyValue("--album-card-x"),
    ),
  ).toBe("");
  await photo
    .getByRole("button", { name: "スケッチを見る", exact: true })
    .click();
  const sketch = page.getByRole("dialog", { name: "アミメキリンのスケッチ" });
  await expect(sketch.locator(".album-card-turn")).toHaveCSS(
    "animation-name",
    "gallery-card-turn",
  );
  await sketch.getByRole("button", { name: "写真を見る", exact: true }).click();
  await expect(photo.locator(".album-card-turn")).toHaveCSS(
    "animation-name",
    "gallery-card-turn",
  );
  await photo.getByRole("button", { name: "スケッチを見る", exact: true }).click();
  await expect(sketch).toBeVisible();
  await sketch.getByRole("button", { name: "一覧に戻る" }).click();
  await expect(page.getByRole("tab", { name: "写真", exact: true })).toHaveAttribute(
    "aria-selected",
    "true",
  );
  await button(page, "アミメキリンの写真を見る").click();
  await photo.getByRole("button", { name: "スケッチを見る", exact: true }).click();
  await page.emulateMedia({ reducedMotion: "reduce" });
  await sketch.getByRole("button", { name: "写真を見る", exact: true }).click();
  await expect(photo.locator(".album-card-turn")).toHaveCSS(
    "animation-name",
    "none",
  );
  await photo.getByRole("img", { name: "撮影した写真", exact: true }).click();
  await expect(photo).toBeVisible();
  await page.mouse.click(5, 22);
  await expect(photo).toBeHidden();
  await button(page, "アミメキリンの写真を見る").click();
  const controls = (await photo
    .locator(".gallery-card-controls")
    .boundingBox())!;
  await page.mouse.click(controls.x + 54, controls.y + 24);
  await expect(photo).toBeHidden();
});

test("サルワールドとおとぎの国の空き枠にシルエットを表示する", async ({ page }) => {
  await savedGallery(page);
  for (const [area, count] of [["サルワールド", 6], ["おとぎの国", 4]] as const) {
    await button(page, "マイアルバムに戻る").click();
    await button(page, area).click();
    const images = page.getByRole("tabpanel").locator(".album-silhouette img");
    await expect(images).toHaveCount(count);
    await expect.poll(() => images.evaluateAll(
      (nodes) => nodes.every((node) => (node as HTMLImageElement).naturalWidth > 0),
    )).toBe(true);
  }
});

test("すべてのエリア別アルバムで画面の上はオレンジ、下はクリームのまま", async ({ page }) => {
  await page.setViewportSize({ width: 402, height: 730 });
  await savedGallery(page);
  for (const area of ["すべての動物", ...zooAreas.map(({ name }) => name)]) {
    await button(page, "マイアルバムに戻る").click();
    await button(page, area).click();
    await expectViewportEdges(page, "rgb(249, 168, 70)", "rgb(255, 250, 240)");
  }
});

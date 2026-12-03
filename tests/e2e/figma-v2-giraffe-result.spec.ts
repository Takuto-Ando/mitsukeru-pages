import { expect, test } from "./fixtures";
import { taskById } from "../../src/content/tasks";

test.use({ reducedMotion: "no-preference", hasTouch: true });

test("長いスケッチ見出しも位置を保ち、難易度と並んで一行に収まる", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 700 });
  await page.emulateMedia({ reducedMotion: "reduce" });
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
  const animal = "タテガミヤマアラシ";
  const task = taskById["kyoto-h-cristata"];
  await page.goto("./");
  await button("つづきから").click();
  await button("アルバム").click();
  await expect(page.getByRole("heading", { name: "マイアルバム" })).toBeVisible();
  // The correction menu only accepts animals with authored sketches. Older
  // album cards still exercise long titles in the same footer.
  await page.evaluate(async ({ animal, taskId }) => {
    const db = await new Promise<IDBDatabase>((resolve, reject) => {
      const request = indexedDB.open("zooketch-figma-replica");
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
    try {
      await new Promise<void>((resolve, reject) => {
        const tx = db.transaction("gallery", "readwrite");
        tx.oncomplete = () => resolve();
        tx.onabort = () => reject(tx.error);
        tx.objectStore("gallery").put({
          id: "archived-porcupine",
          animalName: animal,
          groupId: taskId,
          taskId,
          createdAt: "2026-11-20T12:00:00Z",
          sketch: document.createElement("canvas").toDataURL(),
        });
      });
    } finally {
      db.close();
    }
  }, { animal, taskId: task.id });
  await page.reload();
  await button("つづきから").click();
  await button("アルバム").click();
  await button("アフリカの草原").click();
  await button(animal + "のスケッチを見る").click();

  const card = page.getByRole("dialog").locator(".sketch-result-card");
  const title = card.getByRole("heading", {
    name: `${animal}の${task.part}`,
    exact: true,
  });
  const measuredTitle = title.locator(":scope > span");
  const checkFit = () =>
    measuredTitle.evaluate((text) => {
      const heading = text.parentElement!;
      const difficulty = heading.nextElementSibling!.getBoundingClientRect();
      const bounds = text.getBoundingClientRect();
      const box = heading.getBoundingClientRect();
      return {
        fits: bounds.right <= box.right + 0.25 && box.right < difficulty.left,
        anchored: Math.abs(bounds.left - box.left) < 0.25,
        singleLine: getComputedStyle(heading).whiteSpace === "nowrap",
      };
    });
  await expect
    .poll(checkFit)
    .toEqual({ fits: true, anchored: true, singleLine: true });
  await expect(measuredTitle).not.toHaveCSS("transform", "none");
  await expect(measuredTitle).not.toHaveCSS("letter-spacing", "normal");
  expect(
    await measuredTitle.evaluate(
      (text) =>
        parseFloat(getComputedStyle(text).fontSize) <
        parseFloat(getComputedStyle(text.parentElement!).fontSize),
    ),
  ).toBe(true);

  await page.setViewportSize({ width: 430, height: 850 });
  await expect
    .poll(checkFit)
    .toEqual({ fits: true, anchored: true, singleLine: true });
});

test("ふつうの舌はキリンの下に描けて、葉を一枚ずつ口へ運ぶ", async ({
  page,
}, testInfo) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.addInitScript(() => {
    localStorage.setItem("zooketch-replica-tutorial-v2", "1");
    localStorage.setItem(
      "zooketch-observation-preferences-v1",
      JSON.stringify({ difficulty: 2 }),
    );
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

  const canvas = page.getByTestId("canvas");
  await expect(canvas).toBeVisible({ timeout: 10_000 });
  const speech = page.locator(".mission-pitsune-row .bubble-line-text");
  await expect(speech).toHaveText("舌をよく観察してみて！");
  await expect(speech).toBeVisible();
  await expect(page.getByRole("group", { name: "拡大・縮小" })).toHaveCount(0);
  await expect(button("ペン")).toHaveCSS(
    "background-color",
    "rgb(240, 240, 240)",
  );
  await button("消しゴム").click();
  await expect(button("消しゴム")).toHaveAttribute("aria-pressed", "true");
  await expect(button("消しゴム")).toHaveCSS(
    "background-color",
    "rgb(240, 240, 240)",
  );
  await expect(page.getByText(/なぞった部分だけ消えるよ/)).toHaveCount(0);
  await button("ペン").click();

  const bounds = (await canvas.boundingBox())!;
  const scene = taskById.giraffe.scene;
  const region = scene.regions[0];
  const drawingHeight = scene.frameHeight || 400;
  // The giraffe covers ink drawn across its opaque body.
  await expect(page.locator(".drawing-foreground")).toBeVisible();
  await button("ヒントを見る").click();
  await expect(speech).toHaveText("もうすこし観察してみて！");
  const target = page.getByTestId("drawing-target");
  await expect(target).toBeVisible();
  const layers = await target.evaluate((hint) => {
    const stage = hint.closest(".scene-stage")!;
    return ["svg.drawing-foreground", "canvas"].map(
      (selector) =>
        Number(getComputedStyle(stage.querySelector(selector)!).zIndex) || 0,
    );
  });
  expect(layers[0]).toBeGreaterThan(layers[1]);

  // Paint in the white space above the tongue target, then keep drawing the tongue.
  const position = (x: number, y: number) =>
    [
      bounds.x + (bounds.width * x) / 600,
      bounds.y + (bounds.height * y) / drawingHeight,
    ] as const;
  const [bodyX, bodyY] = position(170, 395);
  const bodyClip = {
    x: Math.round(bodyX) - 2,
    y: Math.round(bodyY) - 2,
    width: 4,
    height: 4,
  };
  const bodyPixels = async () => {
    const png = await page.screenshot({ clip: bodyClip });
    return page.evaluate(async (base64) => {
      const image = new Image();
      image.src = "data:image/png;base64," + base64;
      await image.decode();
      const sample = document.createElement("canvas");
      sample.width = image.naturalWidth;
      sample.height = image.naturalHeight;
      const context = sample.getContext("2d")!;
      context.drawImage(image, 0, 0);
      return Array.from(
        context.getImageData(0, 0, sample.width, sample.height).data,
      );
    }, png.toString("base64"));
  };
  await page.mouse.move(...position(155, 395));
  await page.mouse.down();
  await page.mouse.move(...position(185, 395), { steps: 8 });
  await page.mouse.up();
  await expect
    .poll(() =>
      canvas.evaluate((surface, height) => {
        const element = surface as HTMLCanvasElement;
        return element
          .getContext("2d")!
          .getImageData(
            Math.round((element.width * 170) / 600),
            Math.round((element.height * 395) / height),
            1,
            1,
          ).data[3];
      }, drawingHeight),
    )
    .toBeGreaterThan(0);
  await page.mouse.move(2, 2);
  const setCanvasVisibility = (value: string) =>
    canvas.evaluate((element, visibility) => {
      (element as HTMLCanvasElement).style.visibility = visibility;
    }, value);
  const visibleWithInk = await bodyPixels();
  await setCanvasVisibility("hidden");
  const visibleWithoutInk = await bodyPixels();
  await setCanvasVisibility("");
  // Hiding the canvas leaves the coat color intact within rasterization tolerance.
  expect(
    Math.max(
      ...visibleWithInk.map((value, i) =>
        Math.abs(value - visibleWithoutInk[i]),
      ),
    ),
  ).toBeLessThan(12);

  await page.mouse.move(...position(480, 140));
  await page.mouse.down();
  await page.mouse.move(...position(520, 144), { steps: 8 });
  await page.mouse.up();
  await expect(button("できた！")).toBeDisabled();
  await expect
    .poll(() =>
      canvas.evaluate((element, height) => {
        const surface = element as HTMLCanvasElement;
        return surface
          .getContext("2d")!
          .getImageData(
            Math.round((surface.width * 500) / 600),
            Math.round((surface.height * 142) / height),
            1,
            1,
          ).data[3];
      }, drawingHeight),
    )
    .toBeGreaterThan(0);
  for (let index = 0; index <= 20; index++) {
    const t = index / 20;
    await page.mouse.move(
      bounds.x + (region.x + region.width * (0.2 + 0.6 * t)) * bounds.width,
      bounds.y +
        (region.y + region.height * (0.25 + Math.sin(t * Math.PI) * 0.5)) *
          bounds.height,
    );
    if (!index) await page.mouse.down();
  }
  await page.mouse.move(...position(590, 320), { steps: 6 });
  await page.mouse.up();
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await button("できた！").click();
  await expect(page.locator('[data-purpose="sketch"]')).toHaveCSS(
    "background-color",
    "rgba(206, 140, 52, 0.9)",
  );
  await expect(
    page.getByRole("heading", { name: "なんでこんな形なのかな？" }),
  ).toBeVisible();

  const effect = page.getByTestId("giraffe-leaf-bite");
  const leaves = effect.locator(".giraffe-result-leaf");
  await expect(leaves).toHaveCount(4);
  await expect(effect).toBeVisible();
  const resultCard = page.locator(".design3-result .sketch-result-card");
  const title = resultCard.getByRole("heading", {
    name: "キリンの舌",
    exact: true,
  });
  await expect(title).toBeVisible();
  await expect(title.locator(":scope > span")).toHaveText("キリンの舌");
  const difficulty = resultCard.getByRole("img", { name: "難易度 2 / 3" });
  await expect(difficulty).toBeVisible();
  const difficultyReading = difficulty.locator('ruby[data-reading="なんいど"]');
  await expect(difficultyReading).toHaveCount(1);
  const readingGap = await difficultyReading.evaluate(
    (ruby) =>
      parseFloat(getComputedStyle(ruby, "::after").insetBlockEnd) -
      (ruby as HTMLElement).offsetHeight,
  );
  expect(readingGap).toBeGreaterThan(0);
  const difficultyBounds = (await difficulty.boundingBox())!;
  expect(difficultyBounds.width).toBeCloseTo(153.06, 1);
  expect(difficultyBounds.height).toBeCloseTo(32.93, 1);
  const stage = resultCard.locator(".comparison-stage");
  await expect(stage).toHaveCSS("border-radius", "9px");
  await expect(stage.locator(".comparison-overlay")).toHaveCSS("border-radius", "0px");
  const cardBounds = (await resultCard.boundingBox())!;
  const stageBounds = (await stage.boundingBox())!;
  expect(stageBounds.width).toBeGreaterThan(cardBounds.width * 0.85);
  expect(stageBounds.width).toBeLessThan(cardBounds.width);
  expect(stageBounds.width / stageBounds.height).toBeCloseTo(308 / 348, 2);
  const movingInk = effect.getByTestId("user-lines").locator("path");
  await expect(movingInk).toHaveCount(3);
  await expect
    .poll(() =>
      page.evaluate(async () => {
        const database = await new Promise<IDBDatabase>((resolve, reject) => {
          const open = indexedDB.open("zooketch-figma-replica");
          open.onsuccess = () => resolve(open.result);
          open.onerror = () => reject(open.error);
        });
        const records = await new Promise<{ sketch?: string }[]>(
          (resolve, reject) => {
            const query = database
              .transaction("gallery")
              .objectStore("gallery")
              .getAll();
            query.onsuccess = () => resolve(query.result);
            query.onerror = () => reject(query.error);
          },
        );
        database.close();
        const sketch = records.find((record) => record.sketch)?.sketch;
        if (!sketch) return null;
        const image = new Image();
        image.src = sketch;
        await image.decode();
        const preview = document.createElement("canvas");
        preview.width = image.width;
        preview.height = image.height;
        const context = preview.getContext("2d")!;
        context.drawImage(image, 0, 0);
        return [
          Array.from(context.getImageData(1000, 284, 1, 1).data),
          Array.from(context.getImageData(340, 790, 1, 1).data),
        ];
      }),
    )
    .toEqual([
      [107, 92, 122, 255],
      [173, 130, 83, 255],
    ]);
  for (const [index, asset] of [
    "giraffe-result-leaf.svg",
    "giraffe-result-leaf-2.svg",
    "giraffe-result-leaf-3.svg",
    "giraffe-result-leaf-4.svg",
  ].entries()) {
    await expect(leaves.nth(index)).toHaveAttribute(
      "href",
      new RegExp(`${asset}$`),
    );
  }
  await expect(
    effect.locator(".giraffe-result-branch image").first(),
  ).toHaveAttribute("href", /giraffe-result-branch\.svg$/);
  const drawing = movingInk.last();
  await expect(drawing).toBeVisible();
  const originalPath = await drawing.getAttribute("d");
  const tongue = effect.locator(".giraffe-result-tongue");
  await expect(movingInk.locator("animate[attributeName=d]")).toHaveCount(3);
  const seek = (time: number) =>
    effect.evaluate((element: SVGGElement, milliseconds) => {
      const svg = element.ownerSVGElement!;
      svg.pauseAnimations();
      svg.setCurrentTime(milliseconds / 1000);
    }, time);
  const branch = effect.locator(".giraffe-result-branch");
  await expect(effect.locator("clipPath, mask, [clip-path], [mask]")).toHaveCount(0);
  expect(
    await effect
      .getByTestId("giraffe-bite-body")
      .locator("image")
      .getAttribute("href"),
  ).toMatch(/giraffe-body-motion\.svg$/);

  const shift = (part: typeof tongue) => part.evaluate((element: SVGGraphicsElement) => {
    const transforms = element.transform.animVal;
    return transforms.numberOfItems ? transforms.getItem(0).matrix.f : 0;
  });
  const inkSample = () => drawing.evaluate((path: SVGPathElement) => {
    const length = path.getTotalLength();
    const point = path.getPointAtLength(length / 2);
    return [point.x, point.y];
  });
  const geometry = (bite: number, center: { x: number; y: number }) =>
    effect.evaluate(
      (element, { bite, center }) => {
        const tongue = element.querySelector<SVGGraphicsElement>(
          ".giraffe-result-tongue",
        )!;
        const leaf = element.querySelectorAll<SVGGraphicsElement>(
          ".giraffe-result-leaf",
        )[bite];
        const drawing = Array.from(tongue.querySelectorAll<SVGPathElement>("path")).at(-1)!;
        const length = drawing.getTotalLength();
        const tip = drawing.getPointAtLength(length);
        const distance = Math.hypot(tip.x, tip.y);
        const furthest = Array.from({ length: 81 }, (_, index) => {
          const { x, y } = drawing.getPointAtLength(length * index / 80);
          return {
            arc: Math.abs(tip.x * y - tip.y * x) / distance,
            along: (tip.x * x + tip.y * y) / distance ** 2,
          };
        }).reduce((peak, point) => point.arc > peak.arc ? point : peak);
        const screenTip = new DOMPoint(tip.x, tip.y).matrixTransform(
          drawing.getScreenCTM()!,
        );
        const leafAt = new DOMPoint(center.x, center.y).matrixTransform(
          leaf.getScreenCTM()!,
        );
        const root = new DOMPoint(0, 0).matrixTransform(tongue.getScreenCTM()!);
        const body = element.querySelector<SVGGElement>('[data-testid="giraffe-bite-body"]')!;
        const drawnRoot = element.querySelector<SVGGElement>('[data-testid="giraffe-tongue-root"]')!.transform.baseVal.getItem(0).matrix;
        const attachedRoot = new DOMPoint(drawnRoot.e, drawnRoot.f).matrixTransform(body.getScreenCTM()!);
        const mouth = new DOMPoint(326, 305).matrixTransform(
          body.getScreenCTM()!,
        );
        return {
          root: { x: root.x, y: root.y },
          tip: { x: screenTip.x, y: screenTip.y },
          leaf: { x: leafAt.x, y: leafAt.y },
          rootGap: Math.hypot(root.x - attachedRoot.x, root.y - attachedRoot.y),
          bendRatio: furthest.arc / distance,
          bendPosition: furthest.along,
          tipGap: Math.hypot(leafAt.x - screenTip.x, leafAt.y - screenTip.y),
          mouthGap: Math.hypot(leafAt.x - mouth.x, leafAt.y - mouth.y),
        };
      },
      { bite, center },
    );
  await expect(resultCard.locator(".comparison-overlay")).toHaveCSS(
    "opacity",
    "1",
  );
  await expect(resultCard.locator(".comparison-overlay")).not.toHaveAttribute(
    "data-wait-for-art",
  );
  await seek(0);
  const restingInk = await inkSample();
  await seek(500);
  expect(await shift(branch)).toBeLessThan(0);
  expect(await inkSample()).toEqual(restingInk);
  // The four positions are measured in the original branch artwork.
  const bites = [
    { start: 1650, center: { x: 507.456, y: 239.966 } },
    { start: 3900, center: { x: 533.976, y: 222.83 } },
    { start: 6150, center: { x: 501.472, y: 182.888 } },
    { start: 8400, center: { x: 540.912, y: 185.408 } },
  ];
  await seek(650);
  const falling = await geometry(3, bites[3].center);
  await seek(1450);
  const landed = await geometry(3, bites[3].center);
  expect(falling.leaf.y).toBeLessThan(landed.leaf.y - 20);
  await seek(650);
  const firstFalling = await geometry(0, bites[0].center);
  const lastFalling = await geometry(3, bites[3].center);
  await seek(1450);
  const firstLanded = await geometry(0, bites[0].center);
  expect(firstLanded.leaf.y - firstFalling.leaf.y).toBeCloseTo(
    landed.leaf.y - lastFalling.leaf.y,
    2,
  );
  const body = effect.getByTestId("giraffe-bite-body");
  const verticalShift = () => shift(body);
  const restingStage = await stage.boundingBox();
  for (const [index, { start, center }] of bites.entries()) {
    const leaf = leaves.nth(index);
    await seek(start + 10);
    expect(await inkSample()).toEqual(restingInk);
    const home = await geometry(index, center);
    await seek(start + 630);
    expect(await verticalShift()).toBeLessThan(-8);
    expect((await geometry(index, center)).rootGap).toBeLessThan(0.1);
    expect(await stage.boundingBox()).toEqual(restingStage);
    await seek(start + 990);
    const reachable = await geometry(index, center);
    expect(await shift(branch)).toBe(0);
    expect(reachable.root.x).toBeCloseTo(home.root.x, 3);
    const raised = await verticalShift();
    expect(raised).toBe(index >= 2 ? [-29, -26][index - 2] : [-15, -20][index]);
    expect(reachable.rootGap).toBeLessThan(0.1);
    expect(reachable.bendRatio).toBeGreaterThan(0.1);
    expect(reachable.bendRatio).toBeLessThan(0.48);
    expect(reachable.leaf.x).toBeCloseTo(home.leaf.x, 2);
    expect(reachable.leaf.y).toBeCloseTo(home.leaf.y, 2);
    expect(reachable.tipGap).toBeLessThan(2);
    expect(home.tipGap).toBeGreaterThan(10);
    await seek(start + 1095);
    const shaken = await geometry(index, center);
    expect(Math.hypot(shaken.leaf.x - reachable.leaf.x, shaken.leaf.y - reachable.leaf.y)).toBeGreaterThan(4);
    expect(shaken.rootGap).toBeLessThan(0.1);
    expect(shaken.tipGap).toBeLessThan(2);
    await seek(start + 1205);
    const curled = await geometry(index, center);
    expect(curled.bendRatio).toBeLessThan(0.36);
    expect(curled.bendPosition).toBeGreaterThan(reachable.bendPosition + 0.035);
    expect(curled.tipGap).toBeLessThan(2);
    if (index === 0)
      await stage.screenshot({ path: testInfo.outputPath("tongue-reach.png") });
    if (index === 2)
      await stage.screenshot({ path: testInfo.outputPath("tongue-upper-leaf.png") });

    await seek(start + 1590);
    const retracting = await geometry(index, center);
    expect(retracting.tipGap).toBeLessThan(2);
    expect(retracting.mouthGap).toBeLessThan(home.mouthGap - 6);
    if (index === 0)
      await stage.screenshot({
        path: testInfo.outputPath("tongue-feeding.png"),
      });

    await seek(start + 2080);
    expect(await verticalShift()).toBe(raised);
    expect(await stage.boundingBox()).toEqual(restingStage);
    await seek(start + 2170);
    await expect(leaf).toHaveCSS("opacity", "0");
    if (index === 3) expect((await geometry(index, center)).mouthGap).toBeLessThan(2);
    if (index < bites.length - 1)
      await expect(leaves.nth(index + 1)).toHaveCSS("opacity", "1");
  }
  await seek(11700);
  expect(await verticalShift()).toBe(0);
  expect(await inkSample()).toEqual(restingInk);
  await expect(drawing).toHaveAttribute("d", originalPath!);
  await expect(page.locator(".replica-screen")).toHaveCSS("opacity", "1");
  const result = page.locator(".design3-result");
  const face = (await result.locator(".result-pitsune-face").boundingBox())!;
  expect(face.y + face.height - cardBounds.y).toBeCloseTo(13, 0);
  const actions = (await result.locator(".result-actions").boundingBox())!;
  const bottomInset = page.viewportSize()!.height - actions.y - actions.height;
  expect(bottomInset).toBeCloseTo(33, 0);
  await expect(result).toHaveCSS("background-color", "rgb(255, 249, 239)");
  await expect(page.locator("body")).toHaveCSS("background-color", "rgb(255, 249, 239)");
  await page.screenshot({ path: testInfo.outputPath("result-screen.png") });
  const previousEffect = (await effect.elementHandle())!;
  const replay = result.getByRole("button", { name: "スケッチの動きをもう一度見る" });
  await replay.tap();
  await expect(effect).toBeAttached();
  expect(await previousEffect.evaluate((element) => element.isConnected)).toBe(false);
  await expect.poll(() => effect.evaluate((element: SVGGElement) => {
    const svg = element.ownerSVGElement!;
    return !svg.animationsPaused() && svg.getCurrentTime() < 2;
  })).toBe(true);
  await replay.press("Enter");
  await expect(replay).toBeFocused();

  await page.emulateMedia({ reducedMotion: "reduce" });
  for (const leaf of await leaves.all())
    await expect(leaf).toHaveCSS("opacity", "1");
  expect(await inkSample()).toEqual(restingInk);
  await expect(drawing).toHaveAttribute("d", originalPath!);

  const crop = await resultCard.locator(".comparison-overlay").getAttribute("viewBox");
  await button("写真を撮る").click();
  await button("アルバム").click();
  await button("すべての動物").click();
  const entry = button("キリンのスケッチを見る");
  await expect(entry.locator(".replica-sketch-image")).toHaveAttribute("viewBox", crop!);
  await entry.click();
  const gallery = page.getByRole("dialog");
  await expect(gallery.locator(".comparison-overlay")).toHaveAttribute("viewBox", crop!);
  const albumStage = gallery.locator(".comparison-stage");
  await expect(albumStage).toHaveCSS("border-radius", "9px");
  const albumBounds = (await albumStage.boundingBox())!;
  expect(albumBounds.width / albumBounds.height).toBeCloseTo(
    stageBounds.width / stageBounds.height,
    2,
  );
  await expect(gallery.getByTestId("giraffe-leaf-bite").getByTestId("user-lines").locator("path")).toHaveCount(3);
});

test("むずかしいのツノは頭についたまま突進し、描いた位置で保存される", async ({
  page,
}, testInfo) => {
  await page.setViewportSize({ width: 400, height: 850 });
  await page.addInitScript(() => {
    localStorage.setItem("zooketch-replica-tutorial-v2", "1");
    localStorage.setItem(
      "zooketch-observation-preferences-v1",
      JSON.stringify({ age: 18, difficulty: 3 }),
    );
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

  const draw = page.locator(".design3-draw");
  const canvas = draw.getByTestId("canvas");
  const challenge = button("課題を確認してつぎへ");
  await expect(canvas.or(challenge)).toBeVisible();
  if (await challenge.isVisible()) await challenge.click();
  await expect(canvas).toBeVisible();
  await expect(draw.locator(".drawing-foreground")).toHaveCount(0);
  const drawingViewport = await draw.getByTestId("full-animal-stage").evaluate((node) => {
    const scene = node.getBoundingClientRect();
    const frame = node.parentElement!.getBoundingClientRect();
    return [
      (frame.x - scene.x) * 600 / scene.width,
      (frame.y - scene.y) * 600 / scene.height,
      frame.width * 600 / scene.width,
      frame.height * 600 / scene.height,
    ];
  });
  await button("ヒントを見る").click();
  const hint = draw.getByTestId("drawing-target").locator("image");
  await expect(hint).toBeVisible();
  await expect(hint).toHaveAttribute("href", /giraffe-horns-hint\.svg$/);
  await draw.locator(".drawing-paper").screenshot({
    path: testInfo.outputPath("horns-guide.png"),
  });
  // In the original 402 px frame, the caps start about 96 px below the white
  // card's top. That's logical y ≈79 when plotted on the half-scale canvas.
  const capHeights = await hint.evaluate(async (element) => {
    const image = new Image();
    image.src = element.getAttribute("href")!;
    await image.decode();
    const surface = document.createElement("canvas");
    surface.width = surface.height = 600;
    const pixels = surface.getContext("2d")!;
    pixels.drawImage(image, 0, 0);
    return [140, 249].map((left) => {
      const { data } = pixels.getImageData(left, 60, 43, 100);
      const ink = data.findIndex((alpha, i) => i % 4 === 3 && alpha > 128);
      return ink < 0 ? -1 : 60 + Math.floor(ink / (43 * 4));
    });
  });
  for (const top of capHeights) {
    expect(top).toBeGreaterThanOrEqual(77);
    expect(top).toBeLessThanOrEqual(80);
  }
  const canvasBounds = (await canvas.boundingBox())!;
  // Trace the two horns and the middle detail of Figma's dashed guide in
  // canvas coordinates. These points deliberately don't come from regions.
  const guideStrokes = [
    [
      [160, 137.5], [157, 121.5], [151, 109.5], [144, 101.5], [147, 86.5],
      [156, 80.5], [168, 80.5], [178, 86.5], [182, 97.5], [181, 105.5],
      [186, 120.5], [195, 137.5],
    ],
    [
      [238, 135.5], [246, 121.5], [252, 103.5], [250, 92.5], [257, 83.5],
      [268, 79.5], [280, 82.5], [289, 91.5], [289, 102.5], [280, 110.5],
      [276, 121.5], [273, 135.5],
    ],
    [
      [195, 145.5], [202, 140.5], [209, 127.5], [216, 122.5], [225, 126.5],
      [231, 137.5], [239, 145.5],
    ],
  ];
  const position = ([x, y]: number[]) =>
    [
      canvasBounds.x + (canvasBounds.width * x) / 600,
      canvasBounds.y + (canvasBounds.height * y) / 600,
    ] as const;
  for (const [start, ...points] of guideStrokes) {
    await page.mouse.move(...position(start));
    await page.mouse.down();
    for (const point of points) {
      await page.mouse.move(...position(point), { steps: 4 });
    }
    await page.mouse.up();
  }

  await draw.locator(".drawing-paper").screenshot({
    path: testInfo.outputPath("horns-drawing.png"),
  });
  await button("できた！").click();
  const result = page.locator(".design3-result");
  await expect(
    result.getByRole("heading", { name: "キリンのツノ" }),
  ).toBeVisible();
  await expect(
    result.getByText("キリンの角はよく見ると５本あります。"),
  ).toBeVisible();
  await expect(
    result.getByText("大きな２本は主にケンカの時に使っています。"),
  ).toBeVisible();
  const charge = result.locator(".charge-scene");
  const strokes = charge.getByTestId("user-lines").locator("polyline");
  await expect(strokes).toHaveCount(guideStrokes.length);
  await expect(strokes.first()).toHaveAttribute("stroke", "#ad8253");
  const points = await strokes.evaluateAll((lines) =>
    lines.map((line) => line.getAttribute("points")!),
  );
  const bases = [
    guideStrokes[0].at(-1)!,
    guideStrokes[1][0],
    guideStrokes[2][0],
  ];

  // Verify that the traced bases overlap the head artwork. The left base
  // meets an anti-aliased edge, so a partially opaque pixel is valid.
  const artwork = charge
    .getByTestId("animal-background")
    .first()
    .locator("image");
  const href = (await artwork.getAttribute("href"))!;
  await expect(artwork).toHaveAttribute("href", /giraffe-horns-result\.svg$/);
  const samplesInArt = await page.evaluate(
    async ({ href, bases }) => {
      const image = new Image();
      image.src = href;
      await image.decode();
      const canvas = document.createElement("canvas");
      canvas.width = canvas.height = 600;
      const ctx = canvas.getContext("2d")!;
      ctx.drawImage(image, 0, 0);
      return {
        bases: bases.map(
          ([x, y]) =>
            ctx.getImageData(Math.round(x), Math.round(y), 1, 1).data[3],
        ),
        blankSpace: ctx.getImageData(130, 70, 1, 1).data[3],
      };
    },
    { href, bases },
  );
  for (const alpha of samplesInArt.bases) expect(alpha).toBeGreaterThan(128);
  expect(samplesInArt.blankSpace).toBe(0);

  const stage = result.locator(".comparison-stage");
  const frameAt = (time: number) =>
    stage.evaluate(async (element, milliseconds) => {
      const animations = element
        .getAnimations({ subtree: true })
        .filter(
          (animation) =>
            animation instanceof CSSAnimation &&
            (animation.animationName === "charge-scene" ||
              animation.animationName.startsWith("giraffe-charge-")),
        );
      for (const animation of animations) animation.pause();
      await Promise.all(animations.map((animation) => animation.ready));
      for (const animation of animations) animation.currentTime = milliseconds;

      const scene = element.querySelector<SVGGraphicsElement>(".charge-scene")!;
      const art = scene.querySelector<SVGGraphicsElement>('[data-testid="animal-background"] image')!;
      const ink = scene.querySelector<SVGGraphicsElement>('[data-testid="user-lines"] polyline')!;
      const box = scene.ownerSVGElement!.viewBox.baseVal;
      const midX = box.x + box.width / 2;
      const center = new DOMPoint(midX, box.y + box.height / 2).matrixTransform(
        scene.getCTM()!,
      );
      // The original illustration is opaque at y=350 down the neck's center.
      const neckEnd = new DOMPoint(midX, 350).matrixTransform(scene.getCTM()!);
      const cardEnd = new DOMPoint(midX, box.y + box.height).matrixTransform(
        scene.ownerSVGElement!.getCTM()!,
      );
      const style = getComputedStyle(scene);
      const matrix = new DOMMatrix(style.transform);
      const impact = getComputedStyle(element, "::after");
      return {
        count: animations.length,
        art: art.getCTM()!.toString(),
        ink: ink.getCTM()!.toString(),
        center: { x: center.x, y: center.y },
        neckBleed: neckEnd.y - cardEnd.y,
        scale: matrix.a,
        angle: matrix.b,
        blur: style.filter,
        lines: Number(getComputedStyle(element, "::before").opacity),
        impact: Number(impact.opacity),
        impactArt: impact.backgroundImage,
        impactSize: impact.backgroundSize,
        impactTop: parseFloat(impact.top) / element.clientHeight,
      };
    }, time);
  await expect(result.locator(".comparison-overlay")).toHaveCSS("opacity", "1");
  const resting = await frameAt(0);
  expect(resting.count).toBe(4);
  expect(resting.impact).toBe(0);
  const charges = [
    { pull: 1100, hold: 1426, launch: 1509, hit: 1580, size: "35% 35%", scale: 0.81 },
    { pull: 2650, hold: 2944, launch: 3027, hit: 3100, size: "94% 94%", scale: 0.78 },
  ];
  for (const [index, charge] of charges.entries()) {
    const pullingBack = await frameAt(charge.pull);
    const anticipation = await frameAt(charge.hold);
    expect(pullingBack.scale).toBeCloseTo(charge.scale, 2);
    expect(anticipation.scale).toBeCloseTo(pullingBack.scale, 2);
    expect(pullingBack.neckBleed).toBeGreaterThan(0);
    expect(anticipation.neckBleed).toBeGreaterThan(0);
    if (index === 0)
      await stage.screenshot({ path: testInfo.outputPath("horns-ready.png") });

    const launch = await frameAt(charge.launch);
    expect(launch.scale).toBeGreaterThan(resting.scale);
    expect(launch.blur).toMatch(/blur/);
    expect(launch.lines).toBeGreaterThan(0.2);

    const collision = await frameAt(charge.hit);
    expect(collision.scale).toBeGreaterThan(1.5);
    expect(collision.angle).toBeCloseTo(0, 4);
    expect(collision.center.x).toBeCloseTo(resting.center.x, 2);
    expect(collision.center.y).toBeCloseTo(resting.center.y, 2);
    expect(collision.art).toBe(collision.ink);
    expect(collision.impact).toBeGreaterThan(0.8);
    expect(collision.impactArt).toMatch(/^url\(/);
    expect(collision.impactSize).toBe(charge.size);
    expect(collision.impactTop).toBeCloseTo(-0.27, 2);
    if (index === 0) {
      const isGray = await page.evaluate(async (background) => {
        const crack = new Image();
        crack.src = background.slice(5, -2);
        await crack.decode();
        const surface = document.createElement("canvas");
        surface.width = surface.height = 100;
        const context = surface.getContext("2d")!;
        context.drawImage(crack, 0, 0, 100, 100);
        const { data } = context.getImageData(0, 0, 100, 100);
        let drawn = false;
        for (let i = 0; i < data.length; i += 4) {
          if (data[i + 3] < 128) continue;
          drawn = true;
          if (data[i] < 170 || data[i] !== data[i + 1] || data[i] !== data[i + 2]) return false;
        }
        return drawn;
      }, collision.impactArt);
      expect(isGray).toBe(true);
    }
    await stage.screenshot({ path: testInfo.outputPath(`horns-charge-${index + 1}.png`) });
  }

  const settled = await frameAt(4600);
  expect(settled.scale).toBeCloseTo(1, 3);
  expect(settled.impact).toBe(0);
  await stage.screenshot({ path: testInfo.outputPath("horns-result.png") });
  await page.emulateMedia({ reducedMotion: "reduce" });
  expect((await frameAt(0)).count).toBe(0);
  await page.emulateMedia({ reducedMotion: "no-preference" });

  await button("写真を撮る").click();
  await button("アルバム").click();
  await button("すべての動物").click();
  const entry = button("キリンのスケッチを見る");
  const thumbnail = entry.locator(".replica-sketch-image");
  await expect(thumbnail).toBeVisible();
  await expect(thumbnail.locator("image")).toHaveAttribute("href", /\/whole\/giraffe-horns\.svg$/);
  const thumbnailViewport = (await thumbnail.getAttribute("viewBox"))!.split(" ").map(Number);
  thumbnailViewport.forEach((coordinate, index) =>
    expect(coordinate).toBeCloseTo(drawingViewport[index], 0)
  );
  await expect(thumbnail.locator("polyline")).toHaveCount(guideStrokes.length);
  const recordId = await entry.locator("..").getAttribute("data-record-id");
  const png = await page.evaluate(async (id) => {
    const database = await new Promise<IDBDatabase>((resolve, reject) => {
      const request = indexedDB.open("zooketch-figma-replica");
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
    try {
      return await new Promise<string>((resolve, reject) => {
        const request = database.transaction("gallery").objectStore("gallery").get(id!);
        request.onsuccess = () => resolve(request.result?.sketch);
        request.onerror = () => reject(request.error);
      });
    } finally {
      database.close();
    }
  }, recordId);
  expect(png).toMatch(/^data:image\/png;base64,/);
  const samples = [guideStrokes[0][5], guideStrokes[1][5], guideStrokes[2][3]];
  const row = await page.evaluate(
    async ({ png, samples }) => {
      const image = new Image();
      image.src = png!;
      await image.decode();
      const canvas = document.createElement("canvas");
      canvas.width = image.width;
      canvas.height = image.height;
      const ctx = canvas.getContext("2d")!;
      ctx.drawImage(image, 0, 0);
      return samples.map(([x, y]) =>
        Array.from(
          ctx.getImageData(Math.round(2 * x), Math.round(2 * y), 1, 1).data,
        ),
      );
    },
    { png, samples },
  );
  expect(row).toEqual(samples.map(() => [173, 130, 83, 255]));

  await entry.click();
  const replay = page.getByRole("dialog").locator(".charge-scene");
  await expect(
    replay.getByTestId("user-lines").locator("polyline"),
  ).toHaveCount(guideStrokes.length);
  expect(
    await replay
      .getByTestId("user-lines")
      .locator("polyline")
      .evaluateAll((lines) => lines.map((line) => line.getAttribute("points"))),
  ).toEqual(points);
  await expect(
    page
      .getByRole("dialog")
      .getByText("大きな２本は主にケンカの時に使っています。"),
  ).toBeVisible();
});

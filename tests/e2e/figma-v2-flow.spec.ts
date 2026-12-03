import type { Locator } from "@playwright/test";
import {
  drawGiraffeTongue,
  expect,
  expectLoadingViewportEdges,
  expectViewportEdges,
  mockTutorialModels,
  test,
  useTestCamera,
  viewportEdge,
  type Page,
} from "./fixtures";

function usesProductionShare(baseURL: string): boolean {
  return process.env.E2E_PREVIEW === "1" || baseURL.startsWith("https://");
}

async function expectLicensedTypeface(page: Page, selector: string) {
  if (!process.env.VITE_ADOBE_FONTS_KIT_ID) return;
  await expect(page.locator("html")).toHaveAttribute("data-ui-font", "dnp");
  await expect(page.locator(selector)).toHaveCSS(
    "font-family",
    /^"?dnp-shuei-mgothic-std"?[, ]/,
  );
  await expect(page.locator(selector)).toHaveCSS("font-weight", "600");
  const adobeFace = await page.evaluate(() =>
    [...document.fonts].some(
      (face) =>
        face.family.replace(/["']/g, "") === "dnp-shuei-mgothic-std" &&
        face.weight === "600" &&
        face.status === "loaded",
    ),
  );
  expect(adobeFace).toBe(true);
}

async function expectTutorialCaption(page: Page) {
  const layout = await page.locator(".design3-intro[data-tutorial-step]").evaluate(
    (scene) => {
      const rect = (selector: string) =>
        scene.querySelector(selector)!.getBoundingClientRect();
      const copy = rect(".design3-intro-message");
      const dots = rect(".design3-tutorial-progress");
      const head = rect(".design3-intro-original");
      return {
        clearance: Math.min(copy.top - dots.bottom, head.top - copy.bottom),
        offset: (copy.top + copy.bottom - dots.bottom - head.top) / 2,
        chrome: document.querySelector('meta[name="theme-color"]')?.getAttribute("content"),
      outsideTop: getComputedStyle(document.documentElement).backgroundColor,
      outsideBottom: getComputedStyle(document.body).backgroundColor,
      };
    },
  );
  expect(layout.clearance).toBeGreaterThan(0);
  expect(Math.abs(layout.offset)).toBeLessThan(1);
  expect(layout.chrome).toBe("#fffaf0");
  expect(layout.outsideTop).toBe("rgb(255, 250, 240)");
  expect(layout.outsideBottom).toBe("rgb(223, 230, 195)");
  await expectViewportEdges(page, "rgb(255, 250, 240)", "rgb(223, 230, 195)");
}

async function expectPitsuneFace(
  button: Locator,
  addedGap: number,
  faceColor: number[],
) {
  const icon = button.locator(".pitsune-cta-icon");
  await expect(icon).toBeVisible();
  const position = await icon.evaluate((image) => {
    const iconBounds = image.getBoundingClientRect();
    const label = image.nextElementSibling!.getBoundingClientRect();
    const buttonGap = parseFloat(
      getComputedStyle(image.parentElement!).columnGap,
    );
    return {
      centerOffset:
        iconBounds.y + iconBounds.height / 2 - (label.y + label.height / 2),
      addedGap: label.x - iconBounds.right - buttonGap,
    };
  });
  expect(position.centerOffset).toBeCloseTo(-1, 1);
  expect(position.addedGap).toBeCloseTo(addedGap, 1);
  const colors = await icon.evaluate(async (image: HTMLImageElement) => {
    await image.decode();
    const canvas = document.createElement("canvas");
    canvas.width = 74;
    canvas.height = 68;
    const ctx = canvas.getContext("2d")!;
    ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
    // Sample the centers of the left eye, right eye, and nose.
    return [
      [26, 46],
      [48, 46],
      [37, 49],
    ].map(([x, y]) => [...ctx.getImageData(x, y, 1, 1).data]);
  });
  expect(colors).toEqual(Array(3).fill(faceColor));
}

test("ピツネが元の動きで登場し、Now Loadingは文字とバーを縦の中央に置く", async ({
  page,
}) => {
  await page.setViewportSize({ width: 402, height: 730 });
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.addInitScript(() => {
    if (navigator.serviceWorker)
      navigator.serviceWorker.register = () => Promise.reject();
  });
  await mockTutorialModels(page, { detector: false });
  let finishDownload!: () => void;
  const pauseDownload = new Promise<void>(
    (resolve) => (finishDownload = resolve),
  );
  await page.route("**/models/yolox*.onnx", async (route) => {
    await pauseDownload;
    await route.fulfill({ body: Buffer.alloc(3_659_407) });
  });
  const button = (name: string) =>
    page.getByRole("button", { name, exact: true });
  try {
    await page.goto("./");
    await button("はじめから").click();
    await expect(page.locator(".observation-start-panel")).toHaveCSS(
      "animation-name", "observation-dialog-pop",
    );
    await button("決定！").click();
    await expect(page.locator(".replica-screen[data-first-intro]")).toHaveCSS(
      "animation-name", "tutorial-page-in",
    );
    const mascot = page.locator(".design3-intro-original");
    const progress = page.locator(".design3-tutorial-progress");
    await page.locator(".replica-screen[data-first-intro]").evaluate((screen) =>
      Promise.all(screen.getAnimations().map((animation) => animation.finished)),
    );
    const dots = (await progress.boundingBox())!;
    expect(dots.y).toBeCloseTo(60, 1);
    expect(dots.width).toBeCloseTo(80.75, 1);
    await expect(progress.locator("span").first()).toHaveCSS(
      "background-color", "rgb(249, 168, 70)",
    );
    await expect(progress.locator("span").last()).toHaveCSS(
      "background-color", "rgb(211, 201, 182)",
    );
    await expect(mascot).toHaveCSS(
      "animation-name",
      /^card-mascot-in,\s*pitsune-breathe$/,
    );
    await expect(mascot).toHaveCSS("animation-duration", /^0\.53s[, ]/);
    await button("こんにちは！").click();
    await button("やってみる！").click();
    await button("撮ってみる！").press("Enter");
    const loading = page.getByRole("dialog", { name: "Now Loading…" });
    await expect(loading).toBeVisible({ timeout: 15_000 });
    await expectLoadingViewportEdges(page, [95, 97, 88]);
    await expect(loading).toHaveCSS("animation-name", "observation-dialog-pop");
    await loading.evaluate(async (element) => {
      await Promise.all(element.getAnimations().map((animation) => animation.finished));
    });
    await expect(page.locator(".replica-app")).toHaveAttribute(
      "data-figma-node",
      "276-3421",
    );
    await expect(
      loading.getByText("画像識別モデルをダウンロード中…"),
    ).toBeVisible();
    const panel = (await loading.boundingBox())!;
    const heading = (await loading.getByRole("heading").boundingBox())!;
    const meter = (await loading.getByRole("progressbar").boundingBox())!;
    expect(panel.y + panel.height / 2).toBeCloseTo(358, 0);
    expect(await loading.getByRole("heading").evaluate((heading) =>
      parseFloat(getComputedStyle(heading).fontSize),
    )).toBeCloseTo(33.35, 2);
    await expect(loading.locator(".tutorial-model-caption")).toHaveCSS(
      "font-size", "11.16px",
    );
    expect(heading.y - panel.y).toBeCloseTo(
      panel.y + panel.height - meter.y - meter.height,
      0,
    );
  } finally {
    finishDownload();
  }
});

test("フローAは付録のノード順に進み、同意に従って提出し撮影へ合流する", async ({
  page,
}) => {
  await mockTutorialModels(page);
  await useTestCamera(page, false);
  const base = test.info().project.use.baseURL!;
  const production = usesProductionShare(base);
  const endpoint = production
    ? new URL(
        new URL(base).origin === "https://takuto-ando.github.io"
          ? "https://zooketch.pages.dev/__zooketch-share"
          : "__zooketch-share",
        base,
      ).href
    : "https://script.google.com/macros/s/zooketch-test/exec";
  await page.addInitScript(
    ({ url, production }) => {
      localStorage.setItem(
        "zooketch-share-v1",
        JSON.stringify(production
          ? { consent: true, consentVersion: 2 }
          : { consent: true, endpoint: url, token: "test" }),
      );
    },
    { url: endpoint, production },
  );
  const submissions: { pngBase64: string; photoBase64: string; strokes: unknown[] }[] = [];
  await page.route(endpoint, (route) => {
    if (route.request().method() === "POST") submissions.push(route.request().postDataJSON());
    return route.fulfill({
      status: 204,
      headers: { "Access-Control-Allow-Origin": new URL(base).origin },
    });
  });
  await page.goto("./");
  const button = (name: string) =>
    page.getByRole("button", { name, exact: true });
  const shell = page.locator(".replica-app");
  const node = (id: string) => page.locator(`[data-figma-node="${id}"]`);
  await expect(shell).toHaveAttribute("data-figma-node", "28-100");
  await expect(page).toHaveTitle("ズーケッチ");
  await expect(page.locator(".design3-title-tagline")).toHaveText(
    "描きたせ、動きだせ！",
  );
  await expectLicensedTypeface(page, ".design3-title-tagline");
  await expect(button("つづきから")).toBeDisabled();
  await expect(button("つづきから")).toHaveCSS("opacity", "0.5");
  for (const control of ["はじめから", "つづきから", "Language"]) {
    const bounds = (await button(control).boundingBox())!;
    expect(bounds.x + bounds.width / 2).toBeCloseTo(page.viewportSize()!.width / 2, 0);
  }
  await expect(
    page.getByText("Google連携（準備中）", { exact: true }),
  ).toHaveCount(0);
  await expect(
    button("つづきから").locator('img[src$="/figma/entry/google-g.svg"]'),
  ).toHaveCount(0);
  await expect(
    page.getByRole("link", { name: /ドパガキ版|機能拡張版/ }),
  ).toHaveCount(0);
  const taglineRuby = page.locator(
    ".design3-title-tagline ruby[data-reading=うご]",
  );
  await expect(taglineRuby).toBeVisible();
  expect(
    await taglineRuby.evaluate(
      (ruby) => getComputedStyle(ruby, "::after").content,
    ),
  ).toBe('"うご"');
  if (process.env.VITE_ADOBE_FONTS_KIT_ID) {
    expect(
      await taglineRuby.evaluate(
        (ruby) => getComputedStyle(ruby, "::after").fontWeight,
      ),
    ).toBe("600");
  }
  await button("はじめから").click();
  await page.getByRole("button", { name: "難易度 かんたん", exact: true }).click();
  await button("決定！").click();
  await page.locator(".replica-screen[data-first-intro]").evaluate((screen) => {
    screen.setAttribute("data-test-tutorial-shell", "");
  });
  await expect(button("スキップ")).toHaveCount(0);
  for (const [index, [id, choice, lines]] of [
    [
      "29-683",
      "こんにちは！",
      ["やあ､ぼくは ピツネ。", "しっぽを使って絵を描くんだ！"],
    ],
    [
      "36-778",
      "やってみる！",
      ["ねえ､一緒に スケッチ しない？", "描いた部分が動きだすよ！"],
    ],
    [
      "276-3310",
      "撮ってみる！",
      ["まずは 動物の写真 を撮ってきて！", "ぼくが､途中まで描いてあげる！"],
    ],
  ].entries()) {
    await expect(node(id)).toBeVisible();
    await expect(page.locator(".replica-screen")).toHaveAttribute(
      "data-test-tutorial-shell", "",
    );
    await expect(node(id).locator(".entry-caption-line")).toHaveText(lines);
    const progress = page.getByRole("img", {
      name: `チュートリアル ${index + 1} / 5`,
    });
    await expect(progress.locator("span")).toHaveCount(5);
    await expect(progress.locator("[data-reached]")).toHaveCount(index + 1);
    await expectTutorialCaption(page);
    await expect(button(choice).locator(".intro-action-icon")).toBeVisible();
    await button(choice).click();
  }
  await expect(node("43-1681")).toBeVisible();
  await expect(button("せってい")).toBeDisabled();
  await button("シャッター").click();
  await button("修正").click();
  await button("キリン").click();
  await expect(node("733-4043")).toBeVisible();
  const photoSize = await page
    .getByRole("img", { name: "撮影した動物の写真", exact: true })
    .evaluate(async (element: HTMLImageElement) => {
      await element.decode();
      return [element.naturalWidth, element.naturalHeight];
    });
  expect(photoSize[0] * 5).toBe(photoSize[1] * 4);
  await expect(page.locator(".design3-photo-card")).toHaveAttribute(
    "data-photo-arrival",
    "true",
  );
  await expect(page.getByText("きらりん", { exact: true })).toHaveCount(0);
  await expect(button("撮りなおす")).toBeEnabled();
  await button("撮りなおす").click();
  await expect(node("43-1681")).toBeVisible();
  await button("シャッター").click();
  await button("修正").click();
  await button("キリン").click();
  await expect(node("733-4043")).toBeVisible();
  await expectPitsuneFace(button("描いてもらう"), 2, [249, 168, 70, 255]);
  await button("描いてもらう").click();
  await expect(node("52-5335")).toHaveCount(0);
  await expect(page.locator(".design3-photo-celebration")).toHaveCount(0);
  await expect(page.locator(".photo-animal-bubble")).toHaveCount(0);
  await expect(node("276-3499")).toBeVisible();
  await expectTutorialCaption(page);
  const tutorialLines = node("276-3499").locator(".entry-caption-line");
  await expect(tutorialLines).toHaveText([
    "動物を よーく観察 して、",
    "ぼくのスケッチを完成させてみて！",
  ]);
  const viewport = page.viewportSize()!;
  await page.setViewportSize({ width: 320, height: 568 });
  await expect(tutorialLines.nth(1)).toBeVisible();
  await expectTutorialCaption(page);
  const fitsOneLine = await tutorialLines.nth(1).evaluate(async (line) => {
    await document.fonts.ready;
    const range = document.createRange();
    range.selectNodeContents(line);
    const text = range.getBoundingClientRect();
    return (
      text.height <= line.getBoundingClientRect().height &&
      text.left >= 0 &&
      text.right <= window.innerWidth
    );
  });
  expect(fitsOneLine).toBe(true);
  const firstLine = (await tutorialLines.first().boundingBox())!;
  const dots = (await node("276-3499")
    .getByRole("img", { name: "チュートリアル 4 / 5" })
    .boundingBox())!;
  expect(firstLine.y).toBeGreaterThan(dots.y + dots.height);
  await page.setViewportSize(viewport);
  await expect(
    page.getByRole("img", { name: "チュートリアル 4 / 5" }),
  ).toBeVisible();
  await expect(
    button("描いてみる！").locator(".intro-action-icon"),
  ).toBeVisible();
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.evaluate(() => {
    document.addEventListener("transitionstart", (event) => {
      if (event.propertyName !== "opacity" || !(event.target instanceof Element) ||
          !event.target.hasAttribute("data-leaving")) return;
      if (event.target.matches(".design3-challenge"))
        document.documentElement.dataset.challengeFadeOut = "played";
      if (event.target.matches('[data-purpose="sketch"]'))
        document.documentElement.dataset.celebrationFadeOut = "played";
    });
  });
  await button("描いてみる！").click();
  await expect(node("52-5984")).toBeVisible();
  await expectViewportEdges(page, "rgb(249, 168, 70)", "rgb(249, 168, 70)");
  await expect(page.locator(".design3-challenge")).toHaveCSS(
    "transition-duration", "0.34s",
  );
  await expect(
    node("52-5984").getByText("次は君の番だよ", { exact: false }),
  ).toHaveCount(0);
  await expectLicensedTypeface(
    page,
    ".design3-challenge-prompt .card-lettering-text",
  );
  await expect(
    node("52-5984")
      .getByRole("img", { name: "難易度 1 / 3" })
      .locator(".card-lettering-text"),
  ).toHaveCSS("color", "rgb(249, 168, 70)");
  await expect(button("描きはじめる")).toHaveCount(0);
  await expect(button("課題を確認してつぎへ")).toBeVisible();
  const canvas = page.getByTestId("canvas");
  await expect(node("43-1966")).toBeVisible();
  await expect(canvas).toBeVisible();
  await expect(page.locator("html")).toHaveAttribute("data-challenge-fade-out", "played");
  await expect(page.getByRole("group", { name: "拡大・縮小" })).toHaveCount(0);
  await expect(
    page.getByRole("slider", { name: "ペンの太さ" }),
  ).toHaveAttribute("aria-valuetext", "17");
  await drawGiraffeTongue(page);
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await button("できた！").click();
  const celebration = page.locator('[data-purpose="sketch"]');
  await expect(celebration).toBeVisible();
  await expect(celebration).toHaveCSS("transition-duration", "0.3s");
  await expect(celebration).toHaveCSS("background-color", "rgba(206, 140, 52, 0.9)");
  const praiseCaption = (await celebration.locator("p").boundingBox())!;
  expect(praiseCaption.y).toBeCloseTo(page.viewportSize()!.height / 2 - 184, 0);
  const face = (await celebration.locator(".design3-celebration-mascot > img").first().boundingBox())!;
  expect(face.width).toBeCloseTo(page.viewportSize()!.width * 0.8782, 0);
  const viewportMiddle = page.viewportSize()!.width / 2;
  const cluster = (await celebration.locator(".design3-celebration-mascot").boundingBox())!;
  expect(cluster.x + cluster.width / 2).toBeCloseTo(viewportMiddle, 0);
  expect(praiseCaption.x + praiseCaption.width / 2).toBeCloseTo(viewportMiddle, 0);
  for (const side of ["top", "bottom"] as const)
    await expect(viewportEdge(page, side)).toHaveCSS("visibility", "hidden");
  await expect(canvas).toBeVisible();
  const starGroups = celebration.locator(".photo-celebration-stars");
  await expect(starGroups).toHaveCount(2);
  await expect(starGroups.first()).toHaveCSS("animation-name", "sketch-stars-twinkle");
  await expect(starGroups.first()).toHaveCSS("filter", "none");
  await expect(starGroups.first()).toHaveCSS("animation-delay", "0.1s");
  await expect(starGroups.last()).toHaveCSS("animation-delay", "0.1s");
  await button("スケッチの結果を見る").click();
  await expect(node("66-8363")).toBeVisible();
  await expect(page.locator("html")).toHaveAttribute("data-celebration-fade-out", "played");
  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect(button("描きなおす")).toBeEnabled();
  await button("描きなおす").click();
  await expect(node("43-1966")).toBeVisible();
  await expect(canvas).toBeVisible();
  await expect(button("できた！")).toBeEnabled();
  await button("できた！").click();
  await button("スケッチの結果を見る").click();
  await expect(node("66-8363")).toBeVisible();
  await expect(button("もう一度見る")).toHaveCount(0);
  if (production) {
    await expect.poll(() => submissions.length).toBe(1);
    const [payload] = submissions;
    expect(payload.pngBase64).toMatch(/^iVBOR/);
    expect(payload.strokes.length).toBeGreaterThan(0);
    expect(payload).not.toHaveProperty("photo");
    expect(payload).not.toHaveProperty("token");
    expect(payload.photoBase64).toMatch(/^\/9j\//);
  } else {
    expect(submissions).toEqual([]);
  }
  await expectPitsuneFace(button("つぎへ"), 0, [249, 168, 70, 255]);
  await button("つぎへ").click();
  await expect(node("43-1269")).toBeVisible();
  await expectTutorialCaption(page);
  await expect(node("43-1269").locator(".entry-caption-line")).toHaveText([
    "スケッチは アルバム に保存したよ！",
    "コンプリートを目指して出発しよう！",
  ]);
  const finish = node("43-1269");
  await expect(button("ありがとう！").locator(".card-lettering-text")).toHaveCSS(
    "color",
    "rgb(255, 250, 240)",
  );
  await expect(finish.locator(".pitsune-text-highlight")).toHaveText("アルバム");
  await expect(finish.locator(".pitsune-text-highlight")).toHaveCSS(
    "color",
    "rgb(249, 168, 70)",
  );
  await expect(finish.locator(".entry-caption-line").nth(1)).toHaveCSS(
    "white-space",
    "pre",
  );
  await expect(finish.locator('ruby[data-reading="めざ"]')).toHaveText("目指");
  await expect(finish.locator('ruby[data-reading="しゅっぱつ"]')).toHaveText("出発");
  const originalViewport = page.viewportSize()!;
  await page.setViewportSize({ ...originalViewport, width: 320 });
  for (const line of await finish.locator(".entry-caption-line").all()) {
    const text = await line.evaluate((element) => {
      const range = document.createRange();
      range.selectNodeContents(element);
      const { left, right } = range.getBoundingClientRect();
      return { left, right };
    });
    expect(text.left).toBeGreaterThanOrEqual(0);
    expect(text.right).toBeLessThanOrEqual(320);
  }
  await page.setViewportSize(originalViewport);
  await finish.screenshot({ path: test.info().outputPath("tutorial-finish.png") });
  await expect(
    page.getByRole("img", { name: "チュートリアル 5 / 5" }),
  ).toBeVisible();
  await expect(
    button("ありがとう！").locator(".intro-action-icon"),
  ).toBeVisible();
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await button("ありがとう！").click();
  await expect(node("38-1026")).toBeVisible();
  await expect(button("アルバム")).toHaveAttribute("data-album-prompt", "true");
  const pulse = await button("アルバム").evaluate((album) => {
    const style = getComputedStyle(album, "::before");
    return [style.animationName, style.backgroundColor, style.animationIterationCount];
  });
  expect(pulse).toEqual(["album-invitation-pulse", "rgba(249, 168, 70, 0.4)", "infinite"]);
  await page.reload();
  await button("つづきから").click();
  await expect(button("アルバム")).toHaveAttribute("data-album-prompt", "true");
  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect.poll(() => button("アルバム").evaluate((album) =>
    getComputedStyle(album, "::before").animationName,
  )).toBe("none");
  await button("アルバム").click();
  await page.getByRole("button", { name: /アフリカの草原/ }).click();
  await expect(node("63-6390")).toBeVisible();
  await button("キリンのスケッチを見る").click();
  const galleryDetail = page.getByRole("dialog");
  await expect(
    galleryDetail
      .getByRole("img", { name: "難易度 1 / 3" })
      .locator(".card-lettering-text"),
  ).toHaveCSS("color", "rgb(249, 168, 70)");
  await galleryDetail.getByRole("button", { name: "一覧に戻る" }).click();
  await page.getByRole("tab", { name: "写真", exact: true }).click();
  await expect(node("733-3677")).toBeVisible();
  await button("写真を撮る").click();
  await expect(node("38-1026")).toBeVisible();
  await expect(button("アルバム")).not.toHaveAttribute("data-album-prompt");
  await page.reload();
  await button("つづきから").click();
  await expect(button("アルバム")).not.toHaveAttribute("data-album-prompt");
});

test("フローBは写真確認から通常の難易度選択と描画を通って撮影に戻る", async ({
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
  await page.goto("./");
  const button = (name: string) =>
    page.getByRole("button", { name, exact: true });
  const node = (id: string) => page.locator(`[data-figma-node="${id}"]`);
  await button("つづきから").click();
  await expect(node("38-1026")).toBeVisible();
  await button("シャッター").click();
  await expect(node("733-3972")).toBeVisible();
  await button("修正").click();
  await expect(node("66-7604")).toBeVisible();
  await button("キリン").click();
  await expect(node("733-3887")).toBeVisible();
  await button("描いてもらう").click();
  await expect(node("43-1903")).toBeVisible();
  await expect(node("66-8272")).toBeVisible();
  await expect(node("66-7869")).toBeVisible();
  await button("ヒントを見る").click();
  await expect(node("66-8070")).toBeVisible();
  const drawingButton = (await button("できた！").boundingBox())!;
  expect(drawingButton.y + drawingButton.height).toBeLessThanOrEqual(568 - 20);
  // The 402 × 874 design includes a 62 px status bar and 82 px of Safari chrome.
  await page.setViewportSize({ width: 402, height: 730 });
  expect((await button("できた！").boundingBox())!.y).toBeCloseTo(647, 0);
  expect((await page.locator(".drawing-tools").boundingBox())!.y).toBeCloseTo(544, 0);
  await page.setViewportSize({ width: 320, height: 568 });
  const slider = page.getByRole("slider", { name: "ペンの太さ" });
  await slider.press("ArrowRight");
  const preview = page.locator(".brush-width-preview");
  await expect(slider).toHaveAttribute("aria-valuetext", "22");
  await expect(preview).toBeVisible();
  const previewBox = (await preview.boundingBox())!;
  const viewport = page.viewportSize()!;
  expect(previewBox.x + previewBox.width / 2).toBeCloseTo(
    viewport.width / 2,
    0,
  );
  expect(previewBox.y + previewBox.height / 2).toBeCloseTo(
    viewport.height / 2,
    0,
  );
  await expect(preview).toHaveCSS("--preview-ink", "#6b5c7a");
  await expect(preview).toHaveCount(0);

  await drawGiraffeTongue(page);
  await button("できた！").click();
  await expect(page.locator('[data-purpose="sketch"]')).toBeVisible();
  await expect(node("66-10524")).toBeVisible();
  const resultButton = (await button("写真を撮る").boundingBox())!;
  expect(resultButton.y).toBeCloseTo(drawingButton.y, 1);
  await page.setViewportSize({ width: 402, height: 730 });
  expect((await button("写真を撮る").boundingBox())!.y).toBeCloseTo(647, 0);
  await expect(
    page.getByRole("heading", { name: "なんでこんな形なのかな？" }),
  ).toBeVisible();
  await expect(page.getByText("実物でも、こんな形に見えた？")).toHaveCount(0);
  await expect(button("つぎへ")).toHaveCount(0);
  await button("写真を撮る").click();
  await expect(node("38-1026")).toBeVisible();
});

test("旧URLからも同一本体が開き、設定でふりがなをOFFにできる", async ({
  page,
}) => {
  await page.addInitScript(() =>
    localStorage.setItem("zooketch-replica-tutorial-v2", "1"),
  );
  for (const url of ["./", "plus/", "dopa/", "figma/"]) {
    await page.goto(url);
    await expect(page.locator("[data-variant=product]")).toHaveAttribute(
      "data-screen",
      "title",
    );
    await expect(
      page.getByRole("link", { name: /ドパガキ版|機能拡張版/ }),
    ).toHaveCount(0);
  }
  await page.getByRole("button", { name: "つづきから", exact: true }).click();
  const profile = page.getByRole("button", { name: "せってい", exact: true });
  await profile.click();
  const settings = page.getByRole("dialog", { name: "せってい" });
  const settingsAction = settings.getByRole("button", { name: "設定を閉じる" });
  await expectLicensedTypeface(page, ".observation-difficulty-button");
  const layoutBefore = await settingsAction.boundingBox();
  expect(layoutBefore).not.toBeNull();
  await expect(settings.locator(".observation-preference-row ruby").first()).toBeVisible();
  await settings
    .getByRole("button", { name: "ふりがな ON", exact: true })
    .click();
  await expect(
    settings.getByRole("button", { name: "ふりがな OFF", exact: true }),
  ).toBeVisible();
  await expect(settings.locator(".observation-preference-row ruby")).toHaveCount(0);
  expect(await settingsAction.boundingBox()).toEqual(layoutBefore);
  await expect(settings.getByText("絵の自動送信（研究用）", { exact: true })).toHaveCount(0);
  const consent = settings.getByRole("checkbox", {
    name: "スケッチ・写真を研究用に送信",
  });
  await expect(consent).toBeVisible();
  await expect(consent).toHaveCSS("accent-color", "rgb(134, 168, 67)");
  await expect(consent).not.toBeChecked();
  if (usesProductionShare(test.info().project.use.baseURL!)) {
    await expect(settings.getByLabel(/送信先URL|トークン/)).toHaveCount(0);
    await consent.check();
    await consent.uncheck();
    await expect
      .poll(() =>
        page.evaluate(() =>
          JSON.parse(localStorage.getItem("zooketch-share-v1") ?? "{}"),
        ),
      )
      .toEqual({ consent: false, consentVersion: 2 });
  }
});

test("スケッチ準備と課題タイトルをタップすると描画へ進める", async ({
  page,
}) => {
  await mockTutorialModels(page);
  await page.addInitScript(() => {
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
  const shell = page.locator(".replica-app");
  await page.goto("./");
  await button("はじめから").click();
  await button("決定！").click();
  await button("こんにちは！").click();
  await button("やってみる！").click();
  await button("撮ってみる！").click();
  await button("シャッター").click();
  await button("修正").click();
  await button("キリン").click();
  await button("描いてもらう").click();
  await expect(shell).toHaveAttribute("data-screen", "easel");
  await button("描いてみる！").click();
  await expect(shell).toHaveAttribute("data-screen", "challenge");
  await button("課題を確認してつぎへ").click({ position: { x: 100, y: 100 } });
  await expect(page.getByTestId("canvas")).toBeVisible();

  await page.evaluate(() =>
    localStorage.setItem("zooketch-replica-tutorial-v2", "1"),
  );
  await page.reload();
  await button("つづきから").click();
  await button("シャッター").click();
  await button("修正").click();
  await button("キリン").click();
  await button("描いてもらう").click();
  await expect(shell).toHaveAttribute("data-screen", "easel");
  await button("スケッチの準備を確認してつぎへ").click({
    position: { x: 100, y: 100 },
  });
  await expect(shell).toHaveAttribute("data-screen", "challenge");
});

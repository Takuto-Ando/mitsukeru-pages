import { drawGiraffeTongue, expect, test, type Page } from "./fixtures";
import { penColorsFor } from "../../src/content/sketchPresentation";

const button = (page: Page, name: string) =>
  page.getByRole("button", { name, exact: true });

test.beforeEach(async ({ page }) => {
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
});

async function openDrawing(page: Page, animal: string) {
  await page.goto("./");
  await button(page, "つづきから").click();
  await button(page, "シャッター").click();
  await button(page, "修正").click();
  await button(page, animal).click();
  await button(page, "描いてもらう").click();
  await page.getByTestId("canvas").waitFor();
  await page.evaluate(() => document.fonts.ready);
}

async function expectCenteredPraise(page: Page, message: string) {
  const praise = page.locator('[data-purpose="sketch"]');
  await expect(praise.locator("p")).toHaveText(message);
  const imbalance = await praise.evaluate(async (element) => {
    const caption = element.querySelector("p")!.getBoundingClientRect();
    const stars = [...element.querySelectorAll<HTMLImageElement>(".photo-celebration-stars")];
    const canvas = document.createElement("canvas");
    const boundsBySide = await Promise.all(stars.map(async (img) => {
      await img.decode();
      const { naturalWidth: width, naturalHeight: height } = img;
      canvas.width = width;
      canvas.height = height;
      const context = canvas.getContext("2d")!;
      context.drawImage(img, 0, 0);
      const { data } = context.getImageData(0, 0, width, height);
      const box = img.getBoundingClientRect();
      return [[136, 166], [178, 218], [222, 250]].map(([start, end]) => {
        let left = width;
        let right = -1;
        for (let y = start; y < end; y++) {
          for (let x = 0; x < width; x++) {
            if (data[(y * width + x) * 4 + 3] < 128) continue;
            left = Math.min(left, x);
            right = Math.max(right, x);
          }
        }
        if (right < left) throw new Error("A praise star was not rendered");
        return box.left + ((left + right + 1) / 2) * box.width / width;
      });
    }));
    return [
      Math.abs(caption.left + caption.width / 2 - innerWidth / 2),
      ...boundsBySide[0].map((left, i) =>
        Math.abs((left + boundsBySide[1][i]) / 2 - innerWidth / 2),
      ),
    ];
  });
  for (const offset of imbalance) expect(offset).toBeLessThan(1);
}

test("描画3回で完了が有効になり、形が離れていれば同じ画面でヒントが出る", async ({
  page,
}) => {
  await openDrawing(page, "キリン");
  const palette = page.locator(".drawing-palette");
  for (const label of ["ペン", "2本目のペン", "ペン"]) {
    const pen = button(page, label);
    await pen.click();
    await expect(pen).toHaveAttribute("aria-pressed", "true");
    await pen.click();
    await expect(palette).toBeHidden();
  }
  const canvas = page.getByTestId("canvas");
  const done = button(page, "できた！");
  await expect(done).toBeDisabled();
  const bounds = (await canvas.boundingBox())!;
  for (const [index, x] of [0.23, 0.34, 0.45].entries()) {
    await page.mouse.move(bounds.x + x * bounds.width, bounds.y + 20);
    await page.mouse.down();
    await page.mouse.move(bounds.x + x * bounds.width + 6, bounds.y + 20);
    await page.mouse.up();
    if (index < 2) await expect(done).toBeDisabled();
  }
  await expect(done).toBeEnabled();
  await done.click();
  await expect(canvas).toBeVisible();
  const speech = page.locator(".mission-pitsune-row .bubble-line-text");
  await expect(speech).toHaveText("もうすこし観察してみて！");
  await expect(button(page, "ヒントを見る")).toBeDisabled();
  const spacing = await speech.evaluate((element) => {
    const styles = getComputedStyle(element);
    return parseFloat(styles.letterSpacing) / parseFloat(styles.fontSize);
  });
  expect(spacing).toBeCloseTo(-0.05, 3);

  await drawGiraffeTongue(page);
  await done.click();
  await expectCenteredPraise(page, "上手に描けたね！");
  await expect(page.locator(".design3-result")).toBeVisible();
});

for (const [elapsed, message] of [
  [0, "すばやく描けたね！"],
  [26_000, "よく観察できたね！"],
] as const) {
  test(`見本の自動判定がない課題の声かけ「${message}」`, async ({ page }) => {
    await openDrawing(page, "ホロホロチョウ");
    const canvas = page.getByTestId("canvas");
    for (const x of [20, 35, 50]) await canvas.click({ position: { x, y: 20 } });
    await page.evaluate((offset) => {
      const now = performance.now.bind(performance);
      performance.now = () => now() + offset;
    }, elapsed);
    await button(page, "できた！").click();
    await expectCenteredPraise(page, message);
  });
}

test("ふりがなを切り替えても描画カードとボタンの位置・大きさが変わらない", async ({
  page,
}) => {
  await openDrawing(page, "キリン");
  const hint = button(page, "ヒントを見る");
  const complete = button(page, "できた！");
  const bounds = () =>
    Promise.all([
      page.locator(".sketch-frame").boundingBox(),
      hint.boundingBox(),
      complete.boundingBox(),
    ]);
  const hintReading = hint.locator("ruby[data-reading]").first();
  await expect(hintReading).toBeVisible();
  expect(
    await hintReading.evaluate(
      (element) => getComputedStyle(element, "::after").content,
    ),
  ).not.toBe("none");
  const on = await bounds();

  await page.evaluate(() => localStorage.setItem("zooketch-furigana-v1", "0"));
  await openDrawing(page, "キリン");
  await expect(hint.locator("rt")).toHaveCount(0);
  const off = await bounds();

  for (const [index, rect] of on.entries()) {
    expect(rect).not.toBeNull();
    expect(off[index]).not.toBeNull();
    for (const key of ["x", "y", "width", "height"] as const)
      expect(off[index]![key]).toBeCloseTo(rect![key], 0);
  }
});

test("キリンとホオアカトキでペン色が変わり、太さ変更中だけ画面中央に見本を表示する", async ({
  page,
}) => {
  const tip = () => button(page, "ペン").locator("svg path").first();
  await openDrawing(page, "ホオアカトキ");
  const speech = page.locator(".mission-pitsune-row .bubble-line-text");
  await expect(speech).toBeVisible();
  await button(page, "ヒントを見る").click();
  await expect(speech).toContainText("もうすこし");
  await expect(page.locator(".design3-draw > p")).toHaveCount(0);
  expect(
    await speech.evaluate((text) => getComputedStyle(text).fontSize),
  ).not.toBe("0px");
  await expect(tip()).toHaveAttribute("fill", penColorsFor("kyoto-g-eremita", "kyoto-g-eremita")[0]);
  await openDrawing(page, "キリン");
  await expect(tip()).toHaveAttribute("fill", "#6b5c7a");
  expect(penColorsFor("kyoto-g-eremita", "kyoto-g-eremita")[0]).not.toBe("#6b5c7a");

  const slider = page.getByRole("slider", { name: "ペンの太さ", exact: true });
  await expect(slider).toHaveAttribute("aria-valuetext", "17");
  await expect(button(page, "ペン")).toHaveCSS("background-color", "rgb(240, 240, 240)");
  await expect(button(page, "消しゴム")).toHaveCSS("background-color", "rgb(240, 240, 240)");
  const preview = page.locator(".brush-width-preview");
  const track = (await slider.boundingBox())!;
  await expect(preview).toBeHidden();
  const x = track.x + track.width * 0.2;
  const y = track.y + track.height / 2;
  await page.mouse.move(x, y);
  await page.mouse.down();
  await expect(preview).toBeVisible();
  const narrow = (await preview.boundingBox())!;
  const viewport = page.viewportSize()!;
  expect(narrow.x + narrow.width / 2).toBeCloseTo(viewport.width / 2, 0);
  expect(narrow.y + narrow.height / 2).toBeCloseTo(viewport.height / 2, 0);
  await page.mouse.move(track.x + track.width * 0.9, y);
  await expect
    .poll(async () => (await preview.boundingBox())?.width)
    .toBeGreaterThan(narrow.width);
  await page.mouse.up();
  await expect(preview).toBeHidden();

  await slider.focus();
  await slider.press("ArrowLeft");
  await expect(preview).toBeVisible();
  await expect(preview).toBeHidden();
  await slider.press("End");
  await expect(slider).toHaveAttribute("aria-valuetext", "27");
  await slider.press("Home");
  await expect(slider).toHaveAttribute("aria-valuetext", "8");
});

test("撮影・描画のセリフを強調し、エリア名と修正のルビを文字幅に収める", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await page.goto("./");
  await page.evaluate(() => {
    navigator.mediaDevices.getUserMedia = async () => {
      const canvas = document.createElement("canvas");
      canvas.width = 640;
      canvas.height = 480;
      const context = canvas.getContext("2d")!;
      let frame = 0;
      const paint = () => {
        context.fillStyle = frame++ % 2 ? "#74bbb0" : "#7dbbb0";
        context.fillRect(0, 0, canvas.width, canvas.height);
      };
      paint();
      const stream = canvas.captureStream(10);
      const timer = window.setInterval(() => {
        if (stream.active) paint();
        else window.clearInterval(timer);
      }, 100);
      return stream;
    };
  });
  await button(page, "つづきから").click();
  const accent = page.locator(".pitsune-bubble .pitsune-text-highlight");
  await expect(accent).toHaveText("動物の写真");
  await expect(accent).toHaveCSS("color", "rgb(249, 168, 70)");

  await expect(page.locator(".camera-frame video")).toBeVisible();
  await button(page, "シャッター").click();
  await button(page, "修正").click();
  await button(page, "キリン").click();
  await expect(page.locator(".design3-photo-card")).toContainText("アフリカの草原");
  const labels = [
    button(page, "修正").locator("ruby[data-reading]"),
    page.locator('.design3-photo-card ruby[data-reading="そうげん"]'),
  ];
  await page.evaluate(() => document.fonts.ready);
  for (const label of labels) {
    await expect(label).toBeVisible();
    const widths = await label.evaluate((ruby) => {
      const style = getComputedStyle(ruby, "::after");
      const context = document.createElement("canvas").getContext("2d")!;
      context.font = [style.fontWeight, style.fontSize, style.fontFamily].join(
        " ",
      );
      const aspect =
        style.transform === "none"
          ? 1
          : new DOMMatrixReadOnly(style.transform).a;
      return {
        reading:
          context.measureText(ruby.getAttribute("data-reading")!).width *
          aspect,
        kanji: ruby.getBoundingClientRect().width,
      };
    });
    expect(widths.reading).toBeLessThanOrEqual(widths.kanji + 0.25);
  }

  await expect(
    page.locator(".design3-photo-fact .zoo-card-summary-line").first(),
  ).toHaveCSS(
    "font-weight",
    process.env.VITE_ADOBE_FONTS_KIT_ID ? "600" : "700",
  );
  await button(page, "描いてもらう").click();
  const titleRuby = page.locator(".design3-challenge h1 ruby").first();
  await expect(titleRuby).toBeVisible();
  expect(
    await titleRuby.evaluate((ruby) => getComputedStyle(ruby, "::after").color),
  ).toBe("rgb(255, 255, 255)");
  await expect(page.getByTestId("canvas")).toBeVisible();
  await expect(accent).toHaveText("舌");
  await expect(accent).toHaveCSS("color", "rgb(249, 168, 70)");
});

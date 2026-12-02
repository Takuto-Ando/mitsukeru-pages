import { expect, test, type Page } from "./fixtures";

const button = (page: Page, name: string) =>
  page.getByRole("button", { name, exact: true });

async function mockCamera(page: Page, error: string) {
  await page.addInitScript((initialError) => {
    localStorage.setItem("zooketch-replica-tutorial-v2", "1");
    const camera = {
      requests: [] as MediaStreamConstraints[],
      error: initialError,
      pictures: 0,
      stops: 0,
    };
    Object.assign(window, { testCamera: camera });
    const permission = Object.assign(new EventTarget(), {
      state: initialError === "NotAllowedError" ? "denied" : "granted",
    });
    Object.defineProperty(navigator, "permissions", {
      configurable: true,
      value: { query: async () => permission },
    });
    window.addEventListener("test:grant-camera", () => {
      camera.error = "";
      permission.state = "granted";
      permission.dispatchEvent(new Event("change"));
    });
    window.addEventListener("test:release-camera", () => {
      camera.error = "";
      window.dispatchEvent(new Event("focus"));
    });
    const track = Object.assign(new EventTarget(), {
      stop() {
        camera.stops++;
      },
    });
    Object.defineProperty(navigator, "mediaDevices", {
      configurable: true,
      value: {
        getUserMedia: async (constraints: MediaStreamConstraints) => {
          camera.requests.push(constraints);
          const hasConstraints = typeof constraints.video === "object";
          if (
            camera.error &&
            (camera.error !== "OverconstrainedError" || hasConstraints)
          )
            throw new DOMException("Cannot open camera", camera.error);
          return { getTracks: () => [track], getVideoTracks: () => [track] };
        },
      },
    });
    Object.defineProperties(HTMLVideoElement.prototype, {
      srcObject: { configurable: true, set() {} },
      videoWidth: { configurable: true, get: () => 640 },
      videoHeight: { configurable: true, get: () => 480 },
      play: { configurable: true, value: () => Promise.resolve() },
    });
    const drawImage = CanvasRenderingContext2D.prototype.drawImage;
    CanvasRenderingContext2D.prototype.drawImage = function (
      ...args: Parameters<typeof drawImage>
    ) {
      if (args[0] instanceof HTMLVideoElement) {
        camera.pictures++;
        this.fillRect(0, 0, this.canvas.width, this.canvas.height);
        return;
      }
      return drawImage.apply(this, args);
    };
  }, error);
}

async function openCamera(page: Page) {
  await page.goto("./");
  await button(page, "つづきから").click();
  await expect(
    page.getByRole("heading", { name: "動物を撮影しよう" }),
  ).toBeAttached();
}

for (const scenario of [
  ["許可を戻した", "NotAllowedError", "test:grant-camera"],
  ["他のアプリがカメラを解放した", "NotReadableError", "test:release-camera"],
] as const) {
  test(`${scenario[0]}とき撮影に復帰する`, async ({ page }) => {
    await mockCamera(page, scenario[1]);
    await openCamera(page);
    await expect(
      page.getByText("シャッターで動物を選べます。", { exact: false }),
    ).toBeVisible();
    if (scenario[1] === "NotAllowedError") {
      await expect(
        page.getByText("このサイトのカメラを許可してね。", { exact: false }),
      ).toBeVisible();
    }
    await page.evaluate(
      (event) => window.dispatchEvent(new Event(event)),
      scenario[2],
    );
    await expect(page.locator(".camera-fallback")).toHaveCount(0);
    await button(page, "シャッター").click();
    await expect(page.locator(".captured-preview")).toBeVisible();
  });
}

test("iPhone Safariで許可を拒否するとサイトのカメラ設定を案内する", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await mockCamera(page, "NotAllowedError");
  await page.addInitScript(() => {
    Object.defineProperty(navigator, "userAgent", {
      value:
        "Mozilla/5.0 (iPhone; CPU iPhone OS 26_0 like Mac OS X) AppleWebKit/605.1.15 Version/26.0 Mobile/15E148 Safari/604.1",
    });
  });
  await openCamera(page);
  await expect(
    page.getByText("Webサイトの設定", { exact: false }),
  ).toBeVisible();
  await expect(button(page, "端末の設定を開く")).toHaveCount(0);
  const retry = button(page, "カメラをもう一度開く");
  await expect(retry).toBeEnabled();
  const instructions = (await page.locator(".camera-fallback > span").boundingBox())!;
  const retryButton = (await retry.boundingBox())!;
  expect(instructions.y + instructions.height).toBeLessThan(retryButton.y);
  const buttons = page.locator(".camera-controls button");
  await expect(buttons).toHaveCount(3);
  for (const control of await buttons.all()) {
    const { y, height } = (await control.boundingBox())!;
    expect(y + height).toBeLessThanOrEqual(568 - 12);
  }
});

test("カメラのサイズを確保し、最初のフレームが来てから映像を表示する", async ({ page }) => {
  await page.setViewportSize({ width: 402, height: 730 });
  await mockCamera(page, "");
  await page.addInitScript(() => {
    let hasFrame = false;
    Object.defineProperties(HTMLVideoElement.prototype, {
      videoWidth: { configurable: true, get: () => hasFrame ? 640 : 0 },
      videoHeight: { configurable: true, get: () => hasFrame ? 480 : 0 },
      play: {
        configurable: true,
        value: () => new Promise<void>((resolve) => {
          window.addEventListener("test:camera-frame", () => {
            hasFrame = true;
            resolve();
          }, { once: true });
        }),
      },
    });
  });
  await openCamera(page);
  const frame = page.locator(".camera-frame");
  const video = frame.locator("video");
  await expect(frame).toHaveCSS("background-color", "rgb(217, 217, 217)");
  await expect(video).toHaveCSS("opacity", "0");
  const initial = await frame.boundingBox();
  expect(initial!.y).toBeCloseTo(109, 0);
  expect(initial!.height).toBeCloseTo(502.5, 0);
  const mascot = (await page.locator(".camera-pitsune-binoculars").boundingBox())!;
  expect(mascot.x).toBeCloseTo(22, 0);
  expect(mascot.y).toBeCloseTo(16, 0);
  await page.waitForFunction(() =>
    (window as unknown as { testCamera: { requests: object[] } }).testCamera.requests.length > 0,
  );
  await page.evaluate(() => window.dispatchEvent(new Event("test:camera-frame")));
  await expect(frame).toHaveAttribute("data-camera-live", "true");
  await expect(video).toHaveCSS("opacity", "1");
  expect(await frame.boundingBox()).toEqual(initial);
  expect(await video.boundingBox()).toEqual(initial);
});

test("iPhoneアプリは端末設定を開き、戻ると改めてカメラを開く", async ({
  page,
}) => {
  await mockCamera(page, "NotAllowedError");
  await page.addInitScript(() => {
    Object.assign(window, {
      CapacitorCustomPlatform: { name: "ios" },
      Capacitor: {
        PluginHeaders: [
          {
            name: "CameraPermissionSettings",
            methods: [{ name: "open", rtype: "promise" }],
          },
        ],
        nativePromise(plugin: string, method: string) {
          document.documentElement.dataset.settingsRequest = `${plugin}.${method}`;
          return Promise.resolve({ opened: true });
        },
      },
    });
  });
  await openCamera(page);
  await button(page, "端末の設定を開く").click();
  await expect(page.locator("html")).toHaveAttribute(
    "data-settings-request",
    "CameraPermissionSettings.open",
  );
  await page.evaluate(() => {
    const camera = (window as unknown as { testCamera: { error: string } })
      .testCamera;
    camera.error = "";
    window.dispatchEvent(new Event("zooketch:camera-settings-returned"));
  });
  await expect(page.locator(".camera-fallback")).toHaveCount(0);
  await button(page, "シャッター").click();
  await expect(page.locator(".captured-preview")).toBeVisible();
});

test("背面カメラ向けの条件が使えなくても撮影できる", async ({ page }) => {
  await mockCamera(page, "OverconstrainedError");
  await openCamera(page);
  await button(page, "シャッター").click();
  await expect(page.locator(".captured-preview")).toBeVisible();
});

test("同じ処理内でシャッターを連打しても1枚だけ撮影する", async ({ page }) => {
  await mockCamera(page, "");
  await openCamera(page);
  const shutter = button(page, "シャッター");
  await expect(shutter).toBeEnabled();
  await shutter.evaluate((element) => {
    (element as HTMLButtonElement).click();
    (element as HTMLButtonElement).click();
  });
  await expect(page.locator(".captured-preview")).toBeVisible();
  const captured = await page.evaluate(
    () =>
      (window as unknown as { testCamera: { pictures: number } }).testCamera
        .pictures,
  );
  expect(captured).toBe(1);
});

for (const [condition, error] of [
  ["カメラなし", "NotFoundError"],
  ["HTTPSではない環境", "insecure"],
] as const) {
  test(`${condition}でも止まらず動物を選べる`, async ({ page }) => {
    await mockCamera(page, error);
    if (error === "insecure") {
      await page.addInitScript(() =>
        Object.defineProperty(window, "isSecureContext", { value: false }),
      );
    }
    await openCamera(page);
    await expect(
      page.getByText("シャッターで動物を選べます。", { exact: false }),
    ).toBeVisible();
    await button(page, "シャッター").click();
    await button(page, "修正").click();
    await expect(button(page, "キリン")).toBeVisible();
  });
}

test("ページを離れるとカメラを止め、戻ると開き直す", async ({ page }) => {
  await mockCamera(page, "");
  await openCamera(page);
  const shutter = button(page, "シャッター");
  await expect(shutter).toBeEnabled();
  const state = () =>
    page.evaluate(() => {
      const { requests, stops } = (
        window as unknown as {
          testCamera: { requests: unknown[]; stops: number };
        }
      ).testCamera;
      return { requests: requests.length, stops };
    });
  await page.evaluate(() =>
    window.dispatchEvent(new PageTransitionEvent("pagehide")),
  );
  await expect(shutter).toBeDisabled();
  expect(await state()).toEqual({ requests: 1, stops: 1 });
  await page.evaluate(() =>
    window.dispatchEvent(new PageTransitionEvent("pageshow")),
  );
  await expect(shutter).toBeEnabled();
  expect(await state()).toEqual({ requests: 2, stops: 1 });
});

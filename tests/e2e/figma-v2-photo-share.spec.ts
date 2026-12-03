import type { BrowserContext } from "@playwright/test";
import {
  drawGiraffeTongue,
  expect,
  test,
  useTestCamera,
  type Page,
} from "./fixtures";

const button = (page: Page, name: string) =>
  page.getByRole("button", { name, exact: true });
const consent = (page: Page) =>
  page.getByRole("checkbox", { name: "スケッチ・写真を研究用に送信" });

async function interceptSubmissions(context: BrowserContext) {
  const submissions: Record<string, unknown>[] = [];
  await context.route("**/__zooketch-share", (route) => {
    if (route.request().method() === "POST")
      submissions.push(route.request().postDataJSON());
    const origin = route.request().headers().origin;
    return route.fulfill({
      status: 204,
      headers: origin ? { "Access-Control-Allow-Origin": origin } : {},
    });
  });
  return submissions;
}

async function galleryRecords(page: Page) {
  return page.evaluate(async () => {
    const database = await new Promise<IDBDatabase>((resolve, reject) => {
      const open = indexedDB.open("zooketch-figma-replica");
      open.onsuccess = () => resolve(open.result);
      open.onerror = () => reject(open.error);
    });
    try {
      return await new Promise<
        { id: string; jpeg?: string; albumPhoto: boolean; sketch: boolean }[]
      >((resolve, reject) => {
        const request = database.transaction("gallery").objectStore("gallery").getAll();
        request.onsuccess = () => resolve(request.result.map((row) => ({
          id: row.id,
          jpeg: row.photoBlob?.type,
          albumPhoto: !!row.photo,
          sketch: !!row.sketch,
        })));
        request.onerror = () => reject(request.error);
      });
    } finally {
      database.close();
    }
  });
}

async function finishSketch(page: Page) {
  await button(page, "修正").click();
  await button(page, "キリン").click();
  await button(page, "描いてもらう").click();
  await expect(page.getByTestId("canvas")).toBeVisible({ timeout: 15_000 });
  await drawGiraffeTongue(page);
  await button(page, "できた！").click();
  await expect(button(page, "写真を撮る")).toBeEnabled();
}

test.beforeEach(async ({ baseURL, context, page }) => {
  test.skip(
    process.env.E2E_PREVIEW !== "1" && !baseURL?.startsWith("https://"),
    "写真の提出は公開版ビルドの中継でのみ有効",
  );
  test.setTimeout(55_000);
  await useTestCamera(page, true);
  await context.addInitScript(() => {
    if (navigator.serviceWorker)
      navigator.serviceWorker.register = () => Promise.reject();
  });
});

test("復旧画面で選んだ端末保存済みの図と写真だけを元のIDで送る", async ({
  context,
  page,
}) => {
  const submissions = await interceptSubmissions(context);
  await page.goto("./");
  await page.evaluate(async () => {
    localStorage.setItem("zooketch-share-v1", JSON.stringify({ consent: false, consentVersion: 2 }));
    const db = await new Promise<IDBDatabase>((resolve, reject) => {
      const open = indexedDB.open("zooketch-figma-replica", 2);
      open.onupgradeneeded = () => {
        open.result.createObjectStore("gallery", { keyPath: "id" });
        open.result.createObjectStore("shareOutbox", { keyPath: "id" })
          .createIndex("queueState", ["queue", "state"]);
      };
      open.onsuccess = () => resolve(open.result);
      open.onerror = () => reject(open.error);
    });
    try {
      const canvas = document.createElement("canvas");
      canvas.width = canvas.height = 1200;
      const capture = {
        id: "saved-giraffe",
        createdAt: "2026-12-03T12:04:00Z",
        animalName: "キリン",
        groupId: "giraffe",
        taskId: "giraffe-horns",
        photo: canvas.toDataURL("image/jpeg"),
        sketch: canvas.toDataURL(),
      };
      await new Promise<void>((resolve, reject) => {
        const transaction = db.transaction("gallery", "readwrite");
        const gallery = transaction.objectStore("gallery");
        gallery.put(capture);
        gallery.put({ ...capture, id: "another-giraffe", createdAt: "2026-12-03T11:00:00Z" });
        gallery.put({ ...capture, id: "sample", samplePhoto: true, createdAt: "2026-12-03T11:42:00Z" });
        transaction.oncomplete = () => resolve();
        transaction.onerror = () => reject(transaction.error);
      });
    } finally {
      db.close();
    }
  });

  await page.goto("./?recover-submission=1");
  await expect(page.getByRole("heading", { name: "保存した記録を送る" })).toBeVisible();
  const selected = page.getByRole("button", { name: /21:04.*キリンを送る/ });
  await expect(page.getByRole("button")).toHaveCount(2);
  await selected.click();
  await expect(page.getByRole("status")).toHaveText(/研究用の送信をオン/);
  expect(submissions).toEqual([]);
  await page.evaluate(() => localStorage.setItem("zooketch-share-v1", JSON.stringify({ consent: true, consentVersion: 2 })));
  await selected.click();
  await expect(page.getByRole("status")).toHaveText("写真とスケッチを送信しました。");
  expect(submissions).toHaveLength(1);
  expect(submissions[0]).toMatchObject({
    id: "saved-giraffe",
    createdAt: "2026-12-03T12:04:00Z",
    pngBase64: expect.stringMatching(/^iVBOR/),
    photoBase64: expect.stringMatching(/^\/9j\//),
  });
  const png = Buffer.from(String(submissions[0].pngBase64), "base64");
  expect([png.readUInt32BE(16), png.readUInt32BE(20)]).toEqual([503, 570]);
});

test("表示枠を保存していないツノの提出待ちも、切り出して同じIDで再送する", async ({
  context,
  page,
}) => {
  const submissions = await interceptSubmissions(context);
  await page.goto("./");
  await page.evaluate(async () => {
    localStorage.setItem("zooketch-share-v1", JSON.stringify({ consent: true, consentVersion: 2 }));
    const db = await new Promise<IDBDatabase>((resolve, reject) => {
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
      const canvas = document.createElement("canvas");
      canvas.width = canvas.height = 1200;
      const art = canvas.getContext("2d")!;
      art.fillStyle = "#faf7ec";
      art.fillRect(0, 0, 1200, 1200);
      art.fillStyle = "#835c3b";
      art.fillRect(340, 132, 240, 583);
      const camera = document.createElement("canvas");
      const photo = await (await fetch(camera.toDataURL("image/jpeg"))).arrayBuffer();
      await new Promise<void>((resolve, reject) => {
        const write = db.transaction(["gallery", "shareOutbox"], "readwrite");
        write.objectStore("gallery").put({
          id: "old-horns",
          createdAt: "2026-12-03T11:00:55.000Z",
          groupId: "giraffe",
          taskId: "giraffe-horns",
          animalName: "キリン",
          sketch: canvas.toDataURL(),
          photoBlob: { bytes: new Uint8Array(photo), type: "image/jpeg" },
        });
        write.objectStore("shareOutbox").put({
          id: "old-horns",
          queue: "zooketch-share-queue-v1",
          state: "pending",
          retryAt: 0,
          attempts: 0,
        });
        write.oncomplete = () => resolve();
        write.onerror = () => reject(write.error);
      });
    } finally {
      db.close();
    }
  });
  await page.reload();
  await expect.poll(() => submissions).toHaveLength(1);
  expect(submissions[0]).toMatchObject({
    id: "old-horns",
    taskName: "ツノ",
    photoBase64: expect.stringMatching(/^\/9j\//),
  });
  const png = Buffer.from(String(submissions[0].pngBase64), "base64");
  expect([png.readUInt32BE(16), png.readUInt32BE(20)]).toEqual([503, 570]);
});

test("年齢確認で送信を決定し、実写を絵と同じ記録IDで1回だけ提出する", async ({
  context,
  page,
}) => {
  const submissions = await interceptSubmissions(context);
  await page.goto("./");
  await button(page, "はじめから").click();
  const ageDialog = page.getByRole("dialog", { name: "あなたの年齢を教えてください。" });
  await expect(ageDialog).toBeVisible();
  await expect(consent(page)).toBeChecked();
  expect(await page.evaluate(() => localStorage.getItem("zooketch-share-v1"))).toBeNull();
  await button(page, "難易度 かんたん").click();
  await button(page, "決定！").click();
  await expect(ageDialog).toBeHidden();

  await page.reload();
  await page.evaluate(() => {
    Object.defineProperties(HTMLVideoElement.prototype, {
      videoWidth: { configurable: true, get: () => 2560 },
      videoHeight: { configurable: true, get: () => 1920 },
    });
  });
  await button(page, "つづきから").click();
  await button(page, "せってい").click();
  await expect(page.getByRole("dialog", { name: "せってい" }).getByRole("checkbox")).toHaveCount(1);
  await expect(consent(page)).toBeChecked();
  await page.getByRole("dialog", { name: "せってい" }).screenshot({
    path: test.info().outputPath("photo-consent.png"),
    animations: "disabled",
  });
  await button(page, "設定を閉じる").click();

  await button(page, "シャッター").click();
  await expect.poll(() => galleryRecords(page)).toMatchObject([
    { jpeg: "image/jpeg", albumPhoto: false, sketch: false },
  ]);
  const [original] = await galleryRecords(page);
  await button(page, "撮りなおす").click();
  await expect.poll(() => galleryRecords(page)).toEqual([]);
  await button(page, "シャッター").click();
  const preview = page.getByRole("img", { name: "撮影した動物の写真" });
  await expect(preview).toHaveJSProperty("naturalWidth", 1024);
  await expect(preview).toHaveJSProperty("naturalHeight", 1280);
  const captured = await preview.getAttribute("src");
  expect(captured).toMatch(/^data:image\/jpeg;base64,\/9j\//);
  expect(submissions).toEqual([]);

  await finishSketch(page);
  await expect.poll(() => submissions).toHaveLength(1);
  const [record] = await galleryRecords(page);
  expect(record.id).not.toBe(original.id);
  expect(record).toMatchObject({ jpeg: "image/jpeg", albumPhoto: false, sketch: true });
  expect(submissions[0]).toMatchObject({
    id: record.id,
    groupId: "giraffe",
    pngBase64: expect.stringMatching(/^iVBOR/),
    photoBase64: captured?.split(",")[1],
  });
  expect(submissions[0]).not.toHaveProperty("kind");
  expect(submissions[0]).not.toHaveProperty("token");
  const submittedPng = Buffer.from(String(submissions[0].pngBase64), "base64");
  expect([submittedPng.readUInt32BE(16), submittedPng.readUInt32BE(20)])
    .toEqual([1021, 1155]); // The tongue card crop at 2×, in PNG's IHDR.

  await button(page, "写真を撮る").click();
  await button(page, "アルバム").click();
  await button(page, "すべての動物").click();
  await page.getByRole("tab", { name: "写真", exact: true }).click();
  await button(page, "キリンの写真を見る").click();
  const albumPhoto = page.getByRole("img", { name: "撮影した写真" });
  await expect(albumPhoto).toHaveAttribute("src", /^blob:/);
  await expect(albumPhoto).toHaveJSProperty("naturalHeight", 1280);
  await button(page, "スケッチを見る").click();
  await button(page, "写真を見る").click();
  await expect(albumPhoto).toHaveJSProperty("naturalHeight", 1280);
  expect(submissions).toHaveLength(1);
});

test("年齢確認で送信を外すと写真は端末に残り、後から同意しても自動提出しない", async ({
  context,
  page,
}) => {
  const submissions = await interceptSubmissions(context);
  await page.goto("./");
  await button(page, "はじめから").click();
  await consent(page).uncheck();
  await button(page, "難易度 かんたん").click();
  await button(page, "決定！").click();
  await expect(page.locator(".replica-app")).toHaveAttribute("data-screen", "intro");

  await page.reload();
  await button(page, "つづきから").click();
  await button(page, "シャッター").click();
  await finishSketch(page);
  await expect.poll(() => galleryRecords(page)).toMatchObject([
    { jpeg: undefined, albumPhoto: true, sketch: true },
  ]);
  await button(page, "写真を撮る").click();
  await button(page, "せってい").click();
  await expect(consent(page)).not.toBeChecked();
  await consent(page).check();
  await expect(page.getByText(/未送信 0 件/)).toBeVisible();
  expect(submissions).toEqual([]);
});

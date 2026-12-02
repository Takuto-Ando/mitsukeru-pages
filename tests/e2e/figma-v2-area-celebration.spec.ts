import { adoptedAnimals } from "../../src/content/adoptedAnimals";
import { drawGiraffeTongue, expect, test, type Page } from "./fixtures";

const otherSavannaAnimals = [
  "meerkat",
  "kyoto-h-cristata",
  "kyoto-g-eremita",
  "kyoto-n-meleagris",
  "kyoto-p-ruber", // The legacy alias also fills the flamingo slot.
  "fennec",
  "hippo",
];

async function seedGallery(page: Page, groupIds: string[]) {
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
  await page.route("**/__area-celebration-seed.html", (route) =>
    route.fulfill({ contentType: "text/html", body: "<!doctype html>" }),
  );
  await page.goto("./__area-celebration-seed.html");
  await page.evaluate(
    (ids) =>
      new Promise<void>((resolve, reject) => {
        const open = indexedDB.open("zooketch-figma-replica", 1);
        open.onupgradeneeded = () =>
          open.result.createObjectStore("gallery", { keyPath: "id" });
        open.onerror = () => reject(open.error);
        open.onsuccess = () => {
          const db = open.result;
          const transaction = db.transaction("gallery", "readwrite");
          const gallery = transaction.objectStore("gallery");
          transaction.oncomplete = () => {
            db.close();
            resolve();
          };
          transaction.onerror = () => reject(transaction.error);
          for (const [index, groupId] of ids.entries()) {
            gallery.put({
              id: `seed-${index}`,
              createdAt: "2026-11-29T00:00:00.000Z",
              groupId,
              sketch: "data:image/png;base64,AAAA",
            });
          }
          gallery.put({
            id: "photo-only",
            createdAt: "2026-11-29T00:00:00.000Z",
            groupId: "giraffe",
            photo: "data:image/jpeg;base64,AAAA",
          });
        };
      }),
    groupIds,
  );
  await page.goto("./");
  await page.getByRole("button", { name: "つづきから", exact: true }).click();
}

async function finishGiraffe(page: Page) {
  const button = (name: string) =>
    page.getByRole("button", { name, exact: true });
  await button("シャッター").click();
  await button("修正").click();
  await button("キリン").click();
  await button("描いてもらう").click();
  await drawGiraffeTongue(page);
  await button("できた！").click();
}

test("エリアの最後のスケッチで紙吹雪を出し、同じ動物では繰り返さない", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await seedGallery(page, otherSavannaAnimals);
  await finishGiraffe(page);

  const message = page.locator(".area-celebration-message");
  const confetti = page.locator(".area-celebration-confetti");
  await expect(message).toHaveAttribute("data-all-areas", "false");
  await expect(message).toContainText("アフリカの草原");
  await expect(message).toContainText("コンプリート！");
  await expect(confetti).toBeVisible();
  await expect(message).toHaveCSS("pointer-events", "none");
  await page.getByRole("button", { name: "写真を撮る", exact: true }).click();
  await expect(message).toHaveCount(0);
  await expect(confetti).toHaveCount(0);

  await finishGiraffe(page);
  await expect(page.locator('[data-screen="result"]')).toBeVisible();
  await page.getByRole("button", { name: "写真を撮る", exact: true }).click();
  await expect(message).toHaveCount(0);
});

test("全エリア達成では最後のエリア名を添えて全体達成を表示する", async ({
  page,
}) => {
  await seedGallery(
    page,
    adoptedAnimals.map(({ id }) => id).filter((id) => id !== "giraffe"),
  );
  await finishGiraffe(page);

  const message = page.locator(".area-celebration-message");
  await expect(message).toHaveAttribute("data-all-areas", "true");
  await expect(message).toContainText("アフリカの草原");
  await expect(message).toContainText("ぜんエリア コンプリート！");
  await expect(page.locator(".area-celebration-confetti")).toHaveCount(0);
  await expect(message).toHaveCount(0);
});

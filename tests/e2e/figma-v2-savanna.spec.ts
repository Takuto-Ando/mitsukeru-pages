import { expect, test, useTestCamera, type Page } from "./fixtures";
import { savannaSketches } from "../../src/content/savannaSketches";
import { taskById } from "../../src/content/tasks";

const button = (page: Page, name: string) =>
  page.getByRole("button", { name, exact: true });
const duringStudy = new Date("2026-12-04T12:00:00+09:00");
const unlocked = new Date("2026-12-06T00:00:00+09:00");
const porcupine = "kyoto-h-cristata";
const backgroundLayers: Record<string, string> = {
  meerkat: "meerkat-eyes-sky",
  "fennec-ears": "fennec-ears-sand",
  "fennec-tail": "fennec-tail-sand",
  "hippo-tail": "hippo-tail-ground",
};

for (const [id, sketch] of Object.entries(savannaSketches)) {
  test(`${sketch.animal}の${sketch.part}を撮影から描き、完成とアルバムで再生する`, async ({ page }, testInfo) => {
    await page.clock.setFixedTime(duringStudy);
    await useTestCamera(page, true);
    await page.addInitScript((difficulty) => {
      localStorage.setItem("zooketch-observation-preferences-v1", JSON.stringify({ difficulty }));
    }, sketch.difficulty);
    await page.goto("./");
    await button(page, "つづきから").click();
    await button(page, "シャッター").click();
    await button(page, "修正").click();
    if (id === "meerkat") {
      const savanna = page.getByRole("list", { name: "アフリカの草原", exact: true });
      await expect(savanna.getByRole("button")).toHaveCount(8);
      for (const option of await savanna.getByRole("button").all())
        await expect(option).toBeEnabled();
    }
    await button(page, id === porcupine ? "タテガミヤマアラシ" : sketch.animal).click();
    await button(page, "描いてもらう").click();
    const canvas = page.getByTestId("canvas");
    await expect(canvas).toBeVisible({ timeout: 12_000 });
    const stage = page.getByTestId("full-animal-stage");
    const drawingLayer = sketch.inkLayer === "behind"
      ? ".drawing-foreground image"
      : ".eye-template:not(.drawing-foreground) image";
    await expect(stage.locator(drawingLayer))
      .toHaveAttribute("href", new RegExp(`${sketch.asset}-draw\\.svg$`));
    await expect(stage.locator(".drawing-foreground")).toHaveCount(
      sketch.inkLayer === "behind" || id === "meerkat" ? 1 : 0,
    );
    if (id === "meerkat") {
      await expect(stage.locator(".drawing-foreground image"))
        .toHaveAttribute("href", /meerkat-eyes-foreground\.svg$/);
    }
    await expect(button(page, "ペン").locator("path").first()).toHaveAttribute(
      "fill", sketch.pens[0],
    );
    await button(page, "ヒントを見る").click();
    await expect(stage.getByTestId("drawing-target").locator("image"))
      .toHaveAttribute("href", new RegExp(`${sketch.asset}-guide\\.svg$`));
    const box = (await canvas.boundingBox())!;
    const done = button(page, "できた！");
    const clips = taskById[id].scene.inkClip;
    if (id === porcupine) {
      for (let i = 0; i < 3; i++)
        await page.mouse.click(box.x + box.width * .14, box.y + box.height * .22);
      await expect(done).toBeDisabled();
    }
    const region = taskById[id].scene.regions[0];
    const strokes = clips
      ? await canvas.evaluate((_, clip) => {
          const ctx = document.createElement("canvas").getContext("2d")!;
          const path = new Path2D();
          clip!.forEach((part) => path.addPath(
            new Path2D(part.path), new DOMMatrix([...part.transform]),
          ));
          const found: number[][][] = [];
          for (let y = 300; y > 175 && found.length < 3; y -= 12) {
            for (let x = 180; x < 490; x += 4) {
              if (ctx.isPointInPath(path, x, y) && ctx.isPointInPath(path, x + 10, y - 12)) {
                found.push([[x / 600, y / 600], [(x + 10) / 600, (y - 12) / 600]]);
                break;
              }
            }
          }
          return found;
        }, clips)
      : [0.3, 0.5, 0.69].map((factor) => [
          [region.x + region.width * factor, region.y + region.height * 0.4],
          [region.x + region.width * (factor + 0.03), region.y + region.height * 0.62],
        ]);
    expect(strokes).toHaveLength(3);
    for (const [[x1, y1], [x2, y2]] of strokes) {
      await page.mouse.move(box.x + x1 * box.width, box.y + y1 * box.height);
      await page.mouse.down();
      await page.mouse.move(box.x + x2 * box.width, box.y + y2 * box.height, { steps: 4 });
      await page.mouse.up();
    }
    await expect(done).toBeEnabled();
    await done.click();
    const result = page.locator(".design3-result");
    const animation = result.locator(`[data-savanna-motion="${sketch.asset}"]`);
    await expect(animation).toBeVisible();
    await expect(result.locator(".comparison-overlay")).not.toHaveAttribute("data-wait-for-art");
    await expect(result.getByRole("heading", { name: `${sketch.animal}の${sketch.part}` })).toBeVisible();
    await page.emulateMedia({ reducedMotion: "no-preference" });
    const sourceBackground = backgroundLayers[id];
    if (sourceBackground)
      await expect(animation.locator(`image[href$="${sourceBackground}.svg"]`)).toBeVisible();
    if (["meerkat", "fennec-ears"].includes(id)) {
      const breathing = animation.locator(".savanna-breathe");
      await expect(breathing).toHaveCSS("animation-name", "pitsune-breathe");
      await expect(breathing).toHaveCSS("animation-duration", "3.1s");
    }
    const seek = (time: number) =>
      animation.evaluate(async (element, ms) => {
        const items = element.getAnimations({ subtree: true });
        for (const item of items) item.pause();
        await Promise.all(items.map((item) => item.ready));
        for (const item of items) item.currentTime = ms;
      }, time);
    if (id === "meerkat-tail") {
      const closeup = animation.locator(".savanna-watch-closeup");
      const camera = animation.locator(".savanna-watch-camera");
      const subject = camera.locator(".savanna-watch-subject");
      const cameraScale = () => camera.evaluate((element) => {
        const transform = getComputedStyle(element).transform;
        return transform === "none" ? 1 : new DOMMatrixReadOnly(transform).a;
      });
      await seek(0);
      await expect(closeup.locator("image")).toHaveAttribute("href", /meerkat-tail-draw\.svg$/);
      await expect(closeup).toHaveCSS("opacity", "1");
      await expect(closeup.locator(":scope > rect")).toHaveCount(0);
      await expect(camera.locator('image[href$="meerkat-tail-sky.svg"]')).toBeVisible();
      await expect(subject).toHaveCSS("opacity", "0");
      expect(await cameraScale()).toBeGreaterThan(1.6);
      await seek(680);
      await expect(closeup).toHaveCSS("opacity", "0");
      await expect(subject).toHaveCSS("opacity", "1");
      await seek(1600);
      expect(await cameraScale()).toBeCloseTo(1);

      const fixedInk = animation.locator(".savanna-tail-grounded > g");
      const fixedBody = animation.locator(".savanna-watch-body image");
      const tip = animation.locator(".savanna-tail-tip");
      const head = animation.locator(".savanna-watch");
      const sceneMatrix = (layer: typeof tip) => layer.evaluate((element) => {
        const target = element as SVGGraphicsElement;
        const { a, b, c, d, e, f } = target.ownerSVGElement!
          .getScreenCTM()!.inverse().multiply(target.getScreenCTM()!);
        return [a, b, c, d, e, f];
      });
      const inkAtRest = await sceneMatrix(fixedInk);
      const bodyAtRest = await sceneMatrix(fixedBody);
      const tipAtRest = await sceneMatrix(tip);
      await seek(2700);
      expect(await sceneMatrix(fixedInk)).toEqual(inkAtRest);
      expect(await sceneMatrix(fixedBody)).toEqual(bodyAtRest);
      const tipChecking = await sceneMatrix(tip);
      expect(Math.abs(tipChecking[2] - tipAtRest[2])).toBeGreaterThan(0.06);
      expect(tipChecking.slice(4)).toEqual(tipAtRest.slice(4));
      await expect(head).not.toHaveCSS("transform", "none");
      await seek(4500);
      await expect(tip).toHaveCSS("transform", "none");
      await expect(head).toHaveCSS("transform", "none");
    }
    if (id === "hippo-tail") {
      const tail = animation.locator(".savanna-hippo-tail");
      const center = () => tail.evaluate((element) => {
        const target = element as SVGGElement;
        const point = new DOMPoint()
          .matrixTransform(target.getScreenCTM()!)
          .matrixTransform(target.ownerSVGElement!.getScreenCTM()!.inverse());
        return [point.x, point.y];
      });
      await seek(0);
      const initial = await center();
      await seek(3300);
      const moved = await center();
      expect(moved[0]).toBeCloseTo(initial[0], 3);
      expect(moved[1]).toBeCloseTo(initial[1], 3);
    }
    if (id === "hippo-tail") {
      const mud = animation.locator(".hippo-mud");
      expect(
        await mud.evaluate((layer) =>
          Boolean(layer.nextElementSibling?.querySelector(".savanna-hippo-tail")),
        ),
      ).toBe(true);
      const visibleFlights = async (time: number) => {
        await seek(time);
        return mud.locator(".hippo-mud-streak").evaluateAll((particles) =>
          particles.flatMap((particle) => {
            const { opacity, transform, animationDuration } = getComputedStyle(particle);
            if (Number(opacity) <= 0.5) return [];
            return [{
              distance: Math.abs(new DOMMatrixReadOnly(transform).e),
              duration: parseFloat(animationDuration),
            }];
          }),
        );
      };
      const slow = await visibleFlights(320);
      const fast = await visibleFlights(4640);
      expect(slow.length).toBeGreaterThan(0);
      expect(fast.length).toBeGreaterThan(slow.length);
      expect(Math.max(...fast.map((flight) => flight.distance))).toBeGreaterThan(
        Math.max(...slow.map((flight) => flight.distance)),
      );
      expect(fast[0].duration).toBeLessThan(slow[0].duration);
      expect((await visibleFlights(5300)).length).toBeGreaterThan(0);

      const firstStreak = mud.locator(".hippo-mud-streak").first();
      const firstFlight = await firstStreak.evaluate((particle) =>
        parseFloat(getComputedStyle(particle).getPropertyValue("--mud-flight")),
      );
      const aspectAt = async (progress: number) => {
        await seek(firstFlight * progress);
        return firstStreak.locator(".hippo-mud-shape").evaluate((shape) => {
          const matrix = new DOMMatrixReadOnly(getComputedStyle(shape).transform);
          return Math.hypot(matrix.c, matrix.d) / Math.hypot(matrix.a, matrix.b);
        });
      };
      const launchAspect = await aspectAt(0.16);
      const apexAspect = await aspectAt(0.54);
      expect(launchAspect).toBeGreaterThan(apexAspect + 0.1);
      expect(await aspectAt(1)).toBeLessThan(0.3);
      await expect(firstStreak).toHaveCSS("opacity", "1");
      await seek(firstFlight + 120);
      await expect(firstStreak).toHaveCSS("opacity", "0");
      const puddleOpacity = await mud.locator(".hippo-mud-puddle").first()
        .evaluate((puddle) => Number(getComputedStyle(puddle).opacity));
      expect(puddleOpacity).toBeGreaterThan(0.9);
    }
    if (id === "meerkat") {
      const lenses = animation.locator(".savanna-glint");
      await expect(lenses).toHaveCount(2);
      await expect(lenses.first()).toHaveCSS("animation-name", "gallery-photo-shine");
      await seek(3730);
      expect(Number(await lenses.first().evaluate((lens) => getComputedStyle(lens).opacity))).toBeGreaterThan(.1);
    }
    if (id === "meerkat-claws") {
      const hole = animation.getByTestId("meerkat-dig-hole");
      const hands = animation.locator(".savanna-dig-hand");
      const dust = animation.locator(".savanna-dig-dust");
      const pawPose = (index: number) =>
        hands.nth(index).locator("image").evaluate((image, x) => {
          const paw = image as SVGImageElement;
          const matrix = paw.ownerSVGElement!.getScreenCTM()!.inverse()
            .multiply(paw.getScreenCTM()!);
          const tip = new DOMPoint(x, 370).matrixTransform(matrix);
          return {
            x: tip.x,
            y: tip.y,
            angle: Math.atan2(matrix.b, matrix.a) * 180 / Math.PI,
            scale: Math.hypot(matrix.a, matrix.b),
          };
        }, index === 0 ? 147 : 253);
      const contactInsideHole = (index: number) =>
        dust.nth(index).evaluate((cloud) => {
          const origin = cloud.parentNode as SVGGElement;
          const opening = cloud
            .closest("[data-savanna-motion]")!
            .querySelector<SVGPathElement>(
              '[data-testid="meerkat-dig-hole"] path:nth-child(2)',
            )!;
          const tip = new DOMPoint().matrixTransform(origin.getScreenCTM()!);
          return opening.isPointInFill(
            tip.matrixTransform(opening.getScreenCTM()!.inverse()),
          );
        });
      await expect(hole).toHaveCount(1);
      await expect(animation.locator(".savanna-dig-particle")).toHaveCount(18);
      await seek(0);
      await expect(hole).toHaveCSS("opacity", "0");
      const leftRest = await pawPose(0);
      await seek(646);
      const leftPlanted = await pawPose(0);
      expect(leftPlanted.x - leftRest.x).toBeGreaterThan(30);
      expect(leftRest.y - leftPlanted.y).toBeGreaterThan(10);
      expect(leftPlanted.angle).toBeGreaterThan(0);
      await seek(1010);
      expect(
        Number(
          await dust
            .first()
            .evaluate((cloud) => getComputedStyle(cloud).opacity),
        ),
      ).toBeGreaterThan(0.2);
      await expect(dust.last()).toHaveCSS("opacity", "0");
      await seek(1216);
      const leftRaked = await pawPose(0);
      expect(leftPlanted.x - leftRaked.x).toBeGreaterThan(45);
      expect(leftRaked.y - leftPlanted.y).toBeGreaterThan(12);
      expect(leftRaked.angle).toBeLessThan(0);
      expect(Math.abs(leftRaked.scale - leftPlanted.scale)).toBeLessThan(0.05);
      await seek(1596);
      expect((await pawPose(1)).angle).toBeLessThan(0);
      await seek(1790);
      expect(await contactInsideHole(0)).toBe(true);
      expect(await contactInsideHole(1)).toBe(true);
      await seek(6650);
      await expect(hole).toHaveCSS("opacity", "1");
    }
    if (id === "fennec-tail") {
      const left = animation.locator(".savanna-walk-left");
      const right = animation.locator(".savanna-walk-right");
      await expect(right).toHaveCSS("animation-delay", "-0.67s");
      await seek(320);
      await expect(left).not.toHaveCSS("transform", "none");
      await expect(right).not.toHaveCSS("transform", "none");
    }
    if (id === "fennec-ears") {
      const air = animation.locator(".savanna-breathe .savanna-listen-waves");
      const notes = animation.locator(".savanna-listen-notes");
      const steam = animation.locator(".savanna-breathe .savanna-heat");
      const expectOutward = async (emitters: typeof air) => {
        await expect(emitters).toHaveCount(2);
        const offsets = await emitters.evaluateAll((elements) =>
          elements.map((element) => {
            const signal = element as SVGGElement;
            const ear = signal.parentNode as SVGGElement;
            const signalPoint = new DOMPoint().matrixTransform(signal.getScreenCTM()!);
            const earPoint = new DOMPoint().matrixTransform(ear.getScreenCTM()!);
            return signalPoint.x - earPoint.x;
          }),
        );
        expect(offsets[0]).toBeLessThan(-1);
        expect(offsets[1]).toBeGreaterThan(1);
      };
      await seek(640);
      await expectOutward(air);
      for (const wave of await air.all()) {
        await expect(wave).not.toHaveCSS("filter", "none");
      }
      await expect(animation.locator(".savanna-listen-particles circle")).toHaveCount(6);
      expect(Number(await notes.evaluate((element) => getComputedStyle(element).opacity))).toBeGreaterThan(.4);
      for (const plume of await steam.all()) {
        await expect(plume).toHaveCSS("opacity", "0");
      }
      await seek(5000);
      await expect(notes).toHaveCSS("opacity", "0");
      await expectOutward(steam);
      for (const opacity of await steam.evaluateAll((elements) =>
        elements.map((element) => Number(getComputedStyle(element).opacity)),
      )) {
        expect(opacity).toBeGreaterThan(0.5);
      }
    }
    for (const time of [0, 2400, 5250]) {
      await seek(time);
      await result.locator(".comparison-stage").screenshot({
        path: testInfo.outputPath(`${sketch.asset}-${time}.png`),
      });
    }
    await button(page, "スケッチの動きをもう一度見る").click();
    await expect(animation.locator(".replay-line")).toHaveCount(0);
    await button(page, "写真を撮る").click();
    await button(page, "アルバム").click();
    await button(page, "アフリカの草原").click();
    await button(page, `${id === porcupine ? "タテガミヤマアラシ" : sketch.animal}のスケッチを見る`).click();
    const replay = page.getByRole("dialog").locator(`[data-savanna-motion="${sketch.asset}"]`);
    await expect(replay).toBeVisible();
    if (sourceBackground)
      await expect(replay.locator(`image[href$="${sourceBackground}.svg"]`)).toBeVisible();
  });
}

test("すべての動物の個別ロックを、日曜0時に開いた画面のまま解除する", async ({ page }) => {
  const beforeExpiry = new Date(unlocked.getTime() - 120_000);
  await page.clock.install({ time: beforeExpiry });
  await useTestCamera(page, true);
  await page.goto("./");
  await button(page, "つづきから").click();
  await button(page, "アルバム").click();
  const cats = button(page, "ネコのこみち");
  await expect(cats).toBeDisabled();
  await expect(cats.locator(".album-study-lock")).toBeVisible();
  await expect(button(page, "アフリカの草原")).toBeEnabled();
  await button(page, "すべての動物").click();
  await expect(page.locator('[data-study-locked="true"] .album-study-lock')).toHaveCount(22);
  await page.clock.fastForward(120_000);
  await expect(page.locator('[data-study-locked="true"]')).toHaveCount(0);
});

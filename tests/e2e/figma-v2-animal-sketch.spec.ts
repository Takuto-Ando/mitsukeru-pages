import { expect, test } from "./fixtures";

const scenarios = [
  {
    animal: "キリン",
    title: "キリンの足先",
    difficulty: 1,
    motion: "hoof-run",
    asset: "giraffe-hoof",
    behind: true,
  },
  {
    animal: "フラミンゴ",
    title: "フラミンゴの嘴",
    difficulty: 3,
    motion: "flamingo-feed",
    asset: "flamingo",
    behind: true,
  },
  {
    animal: "ホロホロチョウ",
    title: "ホロホロチョウの模様",
    difficulty: 2,
    motion: "guineafowl-hide",
    asset: "guineafowl",
    behind: false,
  },
  {
    animal: "ホオアカトキ",
    title: "ホオアカトキの嘴",
    difficulty: 3,
    motion: "ibis-dig",
    asset: "ibis",
    behind: true,
  },
] as const;

for (const scenario of scenarios) {
  test(`${scenario.animal}のFigma原画と完成アニメーション`, async ({
    page,
  }, testInfo) => {
    let releaseArt: (() => void) | undefined;
    let requestedArt = false;
    if (scenario.motion === "flamingo-feed") {
      const slowArt = new Promise<void>((resolve) => {
        releaseArt = resolve;
      });
      await page.route("**/flamingo-dive.svg", async (route) => {
        requestedArt = true;
        await slowArt;
        await route.continue();
      });
    }
    await page.setViewportSize({ width: 390, height: 844 });
    await page.addInitScript((difficulty) => {
      localStorage.setItem("zooketch-replica-tutorial-v2", "1");
      localStorage.setItem(
        "zooketch-observation-preferences-v1",
        JSON.stringify({ difficulty }),
      );
      Object.defineProperty(navigator, "mediaDevices", {
        value: {
          getUserMedia: async () => {
            throw new DOMException("Permission denied", "NotAllowedError");
          },
        },
      });
    }, scenario.difficulty);
    const button = (name: string) =>
      page.getByRole("button", { name, exact: true });
    await page.goto("./");
    await button("つづきから").click();
    await button("シャッター").click();
    await button("修正").click();
    await button(scenario.animal).click();
    await button("描いてもらう").click();

    const canvas = page.getByTestId("canvas");
    await expect(canvas).toBeVisible({ timeout: 10_000 });
    const stage = page.getByTestId("full-animal-stage");
    const art = stage.locator(
      scenario.behind ? ".drawing-foreground image" : ".eye-template image",
    );
    await expect(art).toHaveAttribute(
      "href",
      new RegExp(`${scenario.asset}-draw\\.svg$`),
    );
    await expect(stage.locator(".drawing-foreground")).toHaveCount(
      scenario.behind ? 1 : 0,
    );
    await expect(
      page.locator(".mission-pitsune-row .pitsune-bubble"),
    ).toHaveCSS("border-image-width", "24px 28px 28px 37px");
    if (scenario.motion === "flamingo-feed") {
      await expect.poll(() => requestedArt).toBe(true);
      const colors = (name: string) =>
        button(name)
          .locator(".drawing-tool-pen path")
          .evaluateAll((paths) =>
            paths.map((path) => path.getAttribute("fill")),
          );
      expect(await colors("ペン")).toEqual(["#f8ebdc", "#ffdab9", "#f8ebdc"]);
      expect(await colors("2本目のペン")).toEqual([
        "#504944",
        "#ffdab9",
        "#504944",
      ]);
      await expect(button("ペン").locator("svg")).toHaveCSS("filter", /0\.19/);
      await expect(button("ペン").locator("svg")).toHaveCSS("clip-path", /circle\(50%/);
      await expect(button("2本目のペン").locator("svg")).toHaveCSS("filter", "none");
    }
    await button("ヒントを見る").click();
    await expect(
      stage.getByTestId("drawing-target").locator("image"),
    ).toHaveAttribute("href", new RegExp(`${scenario.asset}-guide\\.svg$`));
    if (scenario.motion === "guineafowl-hide") {
      await expect(button("ペン").locator("svg")).toHaveCSS("filter", /0\.25/);
      await expect(button("2本目のペン").locator("svg")).toHaveCSS("filter", /0\.19/);
    }
    const bounds = (await canvas.boundingBox())!;
    const strokes =
      scenario.motion === "hoof-run"
        ? [
            [
              [0.22, 0.63],
              [0.19, 0.67],
              [0.2, 0.76],
              [0.35, 0.77],
              [0.36, 0.69],
              [0.39, 0.77],
              [0.51, 0.76],
              [0.53, 0.69],
              [0.5, 0.63],
            ],
            [
              [0.35, 0.77],
              [0.36, 0.7],
              [0.37, 0.67],
            ],
            [
              [0.41, 0.73],
              [0.49, 0.74],
            ],
          ]
        : scenario.motion === "flamingo-feed"
          ? [
              [
                [0.61, 0.3],
                [0.7, 0.29],
                [0.79, 0.32],
                [0.8, 0.38],
                [0.75, 0.44],
                [0.7, 0.45],
              ],
              [
                [0.6, 0.44],
                [0.68, 0.46],
                [0.71, 0.43],
              ],
              [
                [0.69, 0.36],
                [0.74, 0.38],
              ],
            ]
          : scenario.motion === "ibis-dig"
            ? [
                [
                  [0.47, 0.48],
                  [0.58, 0.59],
                  [0.68, 0.77],
                  [0.77, 0.91],
                ],
                [
                  [0.52, 0.33],
                  [0.65, 0.46],
                  [0.77, 0.69],
                  [0.84, 0.84],
                ],
                [
                  [0.77, 0.91],
                  [0.83, 0.88],
                  [0.84, 0.84],
                ],
              ]
            : [
                [
                  [0.45, 0.48],
                  [0.46, 0.485],
                ],
                [
                  [0.49, 0.49],
                  [0.5, 0.495],
                ],
                [
                  [0.54, 0.52],
                  [0.55, 0.525],
                ],
              ];
    for (const points of strokes) {
      for (const [i, [x, y]] of points.entries()) {
        await page.mouse.move(
          bounds.x + x * bounds.width,
          bounds.y + y * bounds.height,
          { steps: 4 },
        );
        if (!i) await page.mouse.down();
      }
      await page.mouse.up();
    }
    await button("できた！").click();
    await button("スケッチの結果を見る").click();
    const result = page.locator(".design3-result");
    const heading = result.getByRole("heading", {
      name: scenario.title,
      exact: true,
    });
    const headingText = heading.locator(":scope > span");
    await expect(headingText).toHaveText(scenario.title);
    if (process.env.VITE_ADOBE_FONTS_KIT_ID) {
      await expect(headingText).toHaveCSS(
        "font-family",
        /dnp-shuei-mgothic-std/,
      );
      await expect(headingText).toHaveCSS("font-weight", "600");
    }
    const row = heading.locator("..");
    await expect(row).toHaveCSS("align-items", "center");
    await expect(row.getByRole("img", { name: /難易度/ })).toHaveCSS(
      "position",
      "static",
    );
    const centeredDifficulty = await row.locator(".difficulty-pill").evaluate((pill) => {
      const label = pill.querySelector(".card-lettering-text")!.getBoundingClientRect();
      const box = pill.getBoundingClientRect();
      return (label.top + label.bottom - box.top - box.bottom) / 2;
    });
    expect(Math.abs(centeredDifficulty)).toBeLessThan(1);
    const motion = result.getByTestId("figma-animal-motion");
    await expect(motion).toHaveAttribute("data-motion", scenario.motion);
    await expect(motion.locator("[stroke-dasharray]")).toHaveCount(0);
    const overlay = result.locator(".comparison-overlay");
    await expect(overlay).toHaveCSS("opacity", "1");
    await page.emulateMedia({ reducedMotion: "no-preference" });
    if (releaseArt) {
      await expect(overlay).toHaveAttribute("data-wait-for-art", "true");
      await expect(motion.locator(".flamingo-dive")).toHaveCSS(
        "animation-play-state",
        "paused",
      );
      releaseArt();
    }
    await expect(overlay).not.toHaveAttribute("data-wait-for-art");
    const seek = (milliseconds: number) =>
      motion.evaluate(async (element, time) => {
        const animations = element.getAnimations({ subtree: true });
        for (const animation of animations) animation.pause();
        await Promise.all(animations.map((animation) => animation.ready));
        for (const animation of animations) animation.currentTime = time;
      }, milliseconds);
    await seek(0);
    if (scenario.motion === "hoof-run") {
      const legs = motion.locator(".hoof-stride");
      await expect(legs).toHaveCount(2);
      await expect(motion.getByTestId("running-hoof-ink")).toHaveCount(2);
      await expect(motion.locator(":scope > svg")).toHaveAttribute(
        "viewBox",
        "47 188 307.497 348",
      );
      await seek(150);
      expect(
        await legs.evaluateAll((parts) =>
          parts.every((part) => {
            const { b, c, e, f } = new DOMMatrix(
              getComputedStyle(part).transform,
            );
            return b === 0 && c === 0 && e === 0 && f === 0;
          }),
        ),
      ).toBe(true);
      expect(
        await legs.nth(0).evaluate((e) => getComputedStyle(e).transform),
      ).not.toBe(
        await legs.nth(1).evaluate((e) => getComputedStyle(e).transform),
      );
    } else if (scenario.motion === "flamingo-feed") {
      await expect(motion.locator(":scope > svg")).toHaveAttribute(
        "viewBox",
        "47.16 188.069 307.118 347.571",
      );
      const pivot = () =>
        motion.locator(".flamingo-dive").evaluate((body: SVGGElement) => {
          const { x, y } = new DOMPoint().matrixTransform(body.getScreenCTM()!);
          return [x, y];
        });
      const leftEdge = await pivot();
      const head = () =>
        motion.locator(".flamingo-dive").evaluate((body: SVGGElement) => {
          const art = body.querySelector<SVGImageElement>(
            'image[href$="flamingo-dive.svg"]',
          )!;
          const matrix = art.getScreenCTM()!;
          return {
            eyeY: new DOMPoint(261, 320).matrixTransform(matrix).y,
            crestY: new DOMPoint(211, 198.5).matrixTransform(matrix).y,
            stageTop: art.ownerSVGElement!.getBoundingClientRect().top,
          };
        });
      const startHead = await head();
      await expect(motion.locator(".flamingo-shrimp-caught")).toHaveCSS(
        "opacity",
        "0",
      );
      const start = await motion
        .locator(".flamingo-shrimp-swim")
        .evaluate((e) => getComputedStyle(e).transform);
      await seek(728);
      expect(
        await motion
          .locator(".flamingo-shrimp-swim")
          .evaluate((e) => getComputedStyle(e).transform),
      ).not.toBe(start);
      await seek(2260);
      await expect(motion.locator(".flamingo-shrimp-swim")).toHaveCSS(
        "opacity",
        "0",
      );
      await expect(motion.locator(".flamingo-shrimp-caught")).toHaveCSS(
        "opacity",
        "1",
      );
      expect(
        await motion.getByTestId("user-lines").evaluate((ink) => {
          const shrimp = ink
            .closest(".flamingo-dive")!
            .querySelector(".flamingo-shrimp-caught")!;
          return Boolean(
            shrimp.compareDocumentPosition(ink) &
            Node.DOCUMENT_POSITION_FOLLOWING,
          );
        }),
      ).toBe(true);
      await expect(motion.locator(".flamingo-dive")).not.toHaveCSS(
        "transform",
        "none",
      );
      expect(await pivot()).toEqual(leftEdge);
      await seek(5200);
      const finalHead = await head();
      expect(finalHead.eyeY).toBeLessThan(startHead.eyeY - 20);
      expect(finalHead.crestY).toBeGreaterThan(finalHead.stageTop + 4);
      expect(await pivot()).toEqual(leftEdge);
      await result.locator(".comparison-stage").screenshot({
        path: testInfo.outputPath("flamingo-head-lift.png"),
      });
    } else if (scenario.motion === "ibis-dig") {
      const emerging = motion.getByTestId("ibis-worm-emerging");
      const caught = motion.getByTestId("ibis-worm-caught");
      const pose = motion.locator(".ibis-dig-pose");
      const topsoil = motion.locator(".ibis-closed-soil");
      const texture = motion.locator('svg[aria-hidden="true"]');
      await expect(texture).toHaveCount(1);
      const textureTransform = () =>
        texture.evaluate((element: SVGSVGElement) =>
          element.getCTM()!.toString(),
        );
      const initialTexture = await textureTransform();
      const initialTopsoil = await topsoil.evaluate(
        (element) => getComputedStyle(element).transform,
      );
      const olderPose = await pose.evaluate(
        (element) => getComputedStyle(element).transform,
      );
      const bodyGeometry = () => pose.evaluate((element) => {
        const transform = new DOMMatrixReadOnly(getComputedStyle(element).transform);
        const outline = element.querySelector("image[href$='ibis-result-bird.svg']") as SVGImageElement;
        const matrix = outline.getScreenCTM()!;
        const frame = outline.ownerSVGElement!;
        const view = frame.viewBox.baseVal;
        const left = new DOMPoint(view.x, view.y).matrixTransform(frame.getScreenCTM()!).x;
        // The source image boundary and the diagonal crop under the wing stay outside the frame.
        const cut = [[0, 188], [0, 431], [37.6514, 414.416]].map(([x, y]) =>
          new DOMPoint(x, y).matrixTransform(matrix).x - left
        );
        return {
          cut,
          angle: Math.atan2(transform.b, transform.a),
          scaleX: Math.hypot(transform.a, transform.b),
          scaleY: Math.hypot(transform.c, transform.d),
          skew: transform.a * transform.c + transform.b * transform.d,
        };
      });
      const original = await bodyGeometry();
      expect(Math.max(...original.cut)).toBeLessThan(0);
      const beakY = () => caught.evaluate((worm) =>
        new DOMPoint().matrixTransform((worm as SVGGraphicsElement).getScreenCTM()!).y,
      );
      const raised = await beakY();
      await result.locator(".comparison-stage").screenshot({
        path: testInfo.outputPath("ibis-before-dig.png"),
      });
      await expect(emerging).toHaveCSS("opacity", "0");
      await expect(topsoil).toHaveCSS("opacity", "1");
      await seek(2200);
      expect(
        await pose.evaluate((element) => getComputedStyle(element).transform),
      ).not.toEqual(olderPose);
      const digging = await bodyGeometry();
      expect(digging.angle).not.toBeCloseTo(original.angle, 2);
      expect(digging.scaleX).toBeCloseTo(1, 4);
      expect(digging.scaleY).toBeCloseTo(1, 4);
      expect(digging.skew).toBeCloseTo(0, 4);
      expect(digging.cut.every((x) => x < 0)).toBe(true);
      await expect(topsoil).not.toHaveCSS("transform", initialTopsoil);
      expect(await textureTransform()).toBe(initialTexture);
      await expect(emerging).toHaveCSS("opacity", "0");
      await seek(4020);
      expect(await beakY()).toBeGreaterThan(raised + 20);
      expect((await bodyGeometry()).cut.every((x) => x < 0)).toBe(true);
      const groundBeyondBeak = await motion.evaluate((element) => {
        const soil = element.querySelector('[data-testid="ibis-soil-hole"]') as SVGGraphicsElement;
        const anchor = element.querySelector('[data-testid="ibis-worm-caught"]')!.parentElement as unknown as SVGGraphicsElement;
        const local = soil.getScreenCTM()!.inverse();
        const tip = new DOMPoint().matrixTransform(anchor.getScreenCTM()!).matrixTransform(local);
        const hole = soil.getBBox();
        return hole.y + hole.height - tip.y;
      });
      expect(groundBeyondBeak).toBeGreaterThan(16);
      await result.locator(".comparison-stage").screenshot({
        path: testInfo.outputPath("ibis-deep-dig.png"),
      });
      await seek(4240);
      await expect(topsoil).toHaveCSS("opacity", "0");
      expect(await textureTransform()).toBe(initialTexture);
      await expect(emerging).toHaveCSS("opacity", "1");
      const emergence = await emerging.evaluate(
        (element) => getComputedStyle(element).transform,
      );
      await seek(4380);
      expect(
        await emerging.evaluate(
          (element) => getComputedStyle(element).transform,
        ),
      ).not.toEqual(emergence);
      const wormScale = (worm: typeof emerging) => worm.evaluate((element) => {
        const image = element.querySelector("image") as SVGImageElement;
        const frame = image.ownerSVGElement!.getScreenCTM()!.inverse();
        const transform = frame.multiply(image.getScreenCTM()!);
        return Math.hypot(transform.a, transform.b);
      });
      const emergedScale = await wormScale(emerging);
      await seek(4930);
      await expect(emerging).toHaveCSS("opacity", "0");
      await expect(caught).toHaveCSS("opacity", "1");
      expect(await wormScale(caught)).toBeCloseTo(emergedScale, 4);
      const ink = motion.getByTestId("user-lines");
      expect(
        await ink.evaluate((node) => {
          const pose = node.closest(".ibis-dig-pose")!;
          const worm = pose.querySelector(".ibis-worm-caught")!;
          const bird = pose.querySelector(
            'image[href$="ibis-result-bird.svg"]',
          )!;
          return (
            Boolean(
              worm.compareDocumentPosition(node) &
              Node.DOCUMENT_POSITION_FOLLOWING,
            ) &&
            Boolean(
              node.compareDocumentPosition(bird) &
              Node.DOCUMENT_POSITION_FOLLOWING,
            )
          );
        }),
      ).toBe(true);
      await result.locator(".comparison-stage").screenshot({
        path: testInfo.outputPath("ibis-worm-catch.png"),
      });
      await seek(6520);
      expect(await wormScale(caught)).toBeCloseTo(emergedScale, 4);
      await seek(7560);
      await expect(caught).toHaveCSS("opacity", "0");
    } else {
      const light = motion.locator(".guineafowl-dapple");
      const bird = motion.locator(".guineafowl-camouflage");
      await expect(light).toHaveCSS("opacity", "0");
      await expect(bird.getByTestId("user-lines")).toBeVisible();
      expect(
        await light.evaluate((element) =>
          element.nextElementSibling?.classList.contains(
            "guineafowl-camouflage",
          ),
        ),
      ).toBe(true);
      await seek(640);
      await expect(bird.locator(".guineafowl-breath")).not.toHaveCSS(
        "transform",
        "none",
      );
      await seek(4400);
      await expect(light).toHaveCSS("opacity", "1");
      await expect(bird).toHaveCSS("opacity", "0.64");
    }
    await result
      .locator(".comparison-stage")
      .screenshot({ path: testInfo.outputPath(scenario.asset + ".png") });
    await result
      .locator(".sketch-result-card")
      .screenshot({ path: testInfo.outputPath(scenario.asset + "-card.png") });
    const originalStage = await result.locator(".comparison-stage").elementHandle();
    await button("スケッチの動きをもう一度見る").click();
    expect(await originalStage!.evaluate((node) => node.isConnected)).toBe(false);
    await expect(result.locator(".replay-line")).toHaveCount(0);
    const resultStyle = await result.locator(".sketch-result-card").evaluate((node) => {
      const { width, borderColor, backgroundColor } = getComputedStyle(node);
      return { width, borderColor, backgroundColor };
    });
    await result.evaluate((section) => {
      const check = () => {
        if (section.querySelector(".sketch-result-card-heading h2")?.textContent?.includes("キリンの") &&
            !section.dataset.testGiraffeTitle) {
          document.documentElement.dataset.giraffeFlashed = "true";
        }
      };
      section.dataset.testGiraffeTitle = section
        .querySelector(".sketch-result-card-heading h2")?.textContent?.includes("キリンの") ? "true" : "";
      new MutationObserver(check).observe(section, {
        childList: true, subtree: true, characterData: true,
      });
    });
    await button("写真を撮る").click();
    await expect(result).toBeHidden();
    await expect(page.locator("html")).not.toHaveAttribute("data-giraffe-flashed");
    await button("アルバム").click();
    await button("すべての動物").click();
    await button(`${scenario.animal}のスケッチを見る`).click();
    const gallery = page.getByRole("dialog");
    await expect(gallery.locator(".sketch-result-card")).toHaveCSS("border-color", resultStyle.borderColor);
    await expect(gallery.locator(".sketch-result-card")).toHaveCSS("background-color", resultStyle.backgroundColor);
    expect(parseFloat(await gallery.locator(".sketch-result-card").evaluate((node) => getComputedStyle(node).width))).toBeCloseTo(parseFloat(resultStyle.width), 0);
    await expect(gallery.getByTestId("figma-animal-motion")).toHaveAttribute(
      "data-motion",
      scenario.motion,
    );
    await button("スケッチの動きをもう一度見る").click();
    await expect(gallery.getByTestId("figma-animal-motion")).toBeVisible();
  });
}

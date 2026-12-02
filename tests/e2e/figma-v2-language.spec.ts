import { drawGiraffeTongue, expect, test } from "./fixtures";

const languages = [
  {
    code: "en",
    option: "English",
    language: "Language",
    start: "Start",
    resume: "Continue",
    age: "How old are you?",
    close: "Close",
    shutter: "Shutter",
    edit: "Edit",
    search: "Search by animal name",
    animal: "Giraffe",
    draw: "Start the sketch",
    completed: "Done!",
    camera: "Take a photo",
    settings: "Settings",
    album: "Album",
    albumHeading: "My Album",
    area: "African Savanna",
    openCard: "View sketch of Giraffe",
    cardTitle: "Giraffe tongue",
    fact: "Its long tongue strips leaves from branches.",
    font: "Zooketch Rounded Latin",
  },
  {
    code: "zh-Hans",
    option: "简体中文",
    language: "语言",
    start: "开始",
    resume: "继续",
    age: "你今年几岁？",
    close: "关闭",
    shutter: "快门",
    edit: "更改",
    search: "按动物名称搜索",
    animal: "长颈鹿",
    draw: "请皮狐画草图",
    completed: "画好了！",
    camera: "拍照",
    settings: "设置",
    album: "相册",
    albumHeading: "我的相册",
    area: "非洲草原",
    openCard: "查看长颈鹿的画",
    cardTitle: "长颈鹿的舌头",
    fact: "长舌头能把树叶从枝条上卷下来。",
    font: "Zooketch Rounded SC",
  },
] as const;

for (const copy of languages) {
  test(`${copy.code} を選ぶと撮影・スケッチ・アルバムが切り替わり、選択を保存する`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: 320, height: 568 });
    await page.addInitScript(() => {
      localStorage.setItem("zooketch-replica-tutorial-v2", "1");
      Object.defineProperty(navigator, "mediaDevices", {
        value: {
          getUserMedia: async () => {
            throw new DOMException("No camera in this test", "NotAllowedError");
          },
        },
      });
    });
    const button = (name: string) =>
      page.getByRole("button", { name, exact: true });
    await page.goto("./");
    await button("Language").click();
    const languageDialog = page.getByRole("dialog");
    await expect(languageDialog.getByRole("heading").locator("ruby[data-reading='げんご']")).toHaveCount(1);
    await expect(languageDialog.getByRole("button", { name: "简体中文" }).locator("ruby")).toHaveCount(0);
    await page
      .getByRole("dialog")
      .getByRole("button", { name: copy.option })
      .click();
    await expect(page.locator("html")).toHaveAttribute("lang", copy.code);
    const installedFont = await button(copy.resume).evaluate(
      async (element, family) => {
        await document.fonts.ready;
        return (
          getComputedStyle(element).fontFamily.includes(family) &&
          [...document.fonts].some(
            (face) => face.family.includes(family) && face.status === "loaded",
          )
        );
      },
      copy.font,
    );
    expect(installedFont).toBe(true);
    await expect(page.locator("ruby")).toHaveCount(0);
    const startLayout = await button(copy.start).evaluate((element) => {
      const rect = element.getBoundingClientRect();
      const icon = element.querySelector("img")!.getBoundingClientRect();
      const label = element.querySelector(".card-lettering-text")!.getBoundingClientRect();
      return {
        width: rect.width,
        groupOffset: (icon.left + label.right - rect.left - rect.right) / 2,
      };
    });
    expect(startLayout.width / 320).toBeLessThan(0.64);
    expect(startLayout.groupOffset).toBeCloseTo(0, 0);
    await button(copy.start).click();
    await expect(page.getByRole("dialog", { name: copy.age })).toBeVisible();
    if (copy.code === "en") {
      await expect(page.locator(".design3-title-language")).toHaveCSS(
        "font-size",
        /^(11|12|13)[\d.]*px$/,
      );
      await expect(page.locator(".observation-start-panel > p")).toHaveCSS("font-size", "13px");
    }
    await button(copy.close).click();
    await button(copy.resume).click();
    await button(copy.settings).click();
    await expect(
      page.getByRole("dialog", { name: copy.settings }),
    ).toBeVisible();
    await page.keyboard.press("Escape");
    if (copy.code === "en")
      await expect(page.locator(".camera-pitsune .bubble-line-text")).toHaveCSS(
        "font-size",
        /^(16|17|18|19|20)[\d.]*px$/,
      );
    await button(copy.shutter).click();
    await button(copy.edit).click();
    await page.getByRole("searchbox", { name: copy.search }).fill(copy.animal);
    await button(copy.animal).click();
    await button(copy.draw).click();
    await drawGiraffeTongue(page);
    await button(copy.completed).click();
    await expect(
      page
        .locator(".sketch-result-card")
        .getByRole("heading", { name: copy.cardTitle }),
    ).toBeVisible();
    await expect(
      page.locator(".sketch-result-card").getByText(copy.fact),
    ).toBeVisible();
    await expect(page.locator("ruby")).toHaveCount(0);
    await button(copy.camera).click();
    await button(copy.album).click();
    await expect(
      page.getByRole("heading", { name: copy.albumHeading }),
    ).toBeVisible();
    if (copy.code === "en")
      await expect(page.locator(".album-overview-meta").first()).toHaveCSS("font-size", "12px");
    await button(copy.area).click();
    await button(copy.openCard).click();
    await expect(
      page.getByRole("dialog").getByRole("heading", { name: copy.cardTitle }),
    ).toBeVisible();

    await page.reload();
    await expect(button(copy.resume)).toBeVisible();
    await button(copy.language).click();
    await page
      .getByRole("dialog")
      .getByRole("button", { name: "日本語" })
      .click();
    await expect(button("つづきから")).toBeVisible();
    await expect(
      page.locator(".design3-title ruby[data-reading='うご']"),
    ).toBeVisible();
  });
}

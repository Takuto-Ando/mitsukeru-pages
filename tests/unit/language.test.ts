import { expect, test } from "vitest";
import { adoptedAnimals } from "../../src/content/adoptedAnimals";
import { challengeTitle } from "../../src/content/challengeTitle";
import { photoReviewSummary } from "../../src/content/photoReviewSummaries";
import { tasksForGroup } from "../../src/content/tasks";
import { createTranslator } from "../../src/i18n/translations";

for (const language of ["en", "zh-Hans"] as const) {
  test(`${language} で採用30種の動物名と写真カードの二行を表示できる`, () => {
    const translate = createTranslator(language);
    for (const animal of adoptedAnimals) {
      const name = translate(animal.name);
      expect(name, animal.id).not.toBe(animal.name);
      expect(translate(`${animal.name}がいるよ！`)).toContain(name);
      expect(translate(`${animal.name}のスケッチを見る`)).toBe(
        language === "en" ? `View sketch of ${name}` : `查看${name}的画`,
      );
      const lines = photoReviewSummary(animal.id)!.split("\n");
      expect(lines).toHaveLength(2);
      for (const line of lines)
        expect(translate(line), animal.id).not.toBe(line);
      for (const task of tasksForGroup(animal.id)) {
        const title = challengeTitle(task.id, animal.name, task.part);
        expect(translate(task.scene.label), task.id).not.toBe(task.scene.label);
        expect(translate(`${title}を描いてみよう！`), task.id).toContain(
          translate(title),
        );
        expect(translate(title), task.id).not.toBe(title);
      }
    }
  });
}

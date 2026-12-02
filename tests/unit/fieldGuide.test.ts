import { expect, test } from "vitest";
import { adoptedAnimals } from "../../src/content/adoptedAnimals";
import { fieldGuideProgress } from "../../src/content/fieldGuide";

test("図鑑は採用中の全動物をエリアに一度ずつ掲載する", () => {
  const { total, areas } = fieldGuideProgress([]);
  const animals = areas.flatMap((area) => area.animals);

  expect(total).toBe(adoptedAnimals.length);
  expect(animals.map(({ id }) => id).sort()).toEqual(
    adoptedAnimals.map(({ id }) => id).sort(),
  );
  expect(animals.every(({ illustration }) => illustration)).toBe(true);
});

test("写真だけの記録を除き、旧名や別種IDの保存済みスケッチを合算する", () => {
  const { collected, areas } = fieldGuideProgress([
    { sketch: "a", groupId: "sheep" },
    { sketch: "b", groupId: "goat" },
    { sketch: "c", taskId: "kyoto-p-ruber" },
    { sketch: "d", animalName: "ツキノワグマ" },
    { groupId: "fennec" },
    { sketch: "e", groupId: "zebra" },
  ]);

  expect([...collected]).toEqual(["goat", "kyoto-p-chilensis", "bear"]);
  expect(areas.find(({ name }) => name === "アフリカの草原")?.count).toBe(1);
  expect(areas.reduce((sum, area) => sum + area.count, 0)).toBe(collected.size);
});

test("同じ保存記録でエリア別と全体の達成を判定できる", () => {
  const { collected, total, areas } = fieldGuideProgress(
    adoptedAnimals.map(({ id }) => ({ sketch: "saved", groupId: id })),
  );
  expect(collected.size).toBe(total);
  expect(areas.every(({ count, animals }) => count === animals.length)).toBe(
    true,
  );
});

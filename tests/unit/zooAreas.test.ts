import { existsSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { adoptedAnimals } from "../../src/content/adoptedAnimals";
import {
  albumSilhouetteForAnimal,
  allAreaAnimalIds,
  areaForAnimal,
  distinctAnimals,
  zooAreas,
} from "../../src/content/zooAreas";

describe("アルバムのエリア", () => {
  it("指定された順番と内訳で、採用30種をそれぞれ一度だけ含む", () => {
    expect(zooAreas.map(({ animalIds }) => animalIds.length)).toEqual([
      8, 3, 3, 3, 3, 6, 4,
    ]);
    expect(allAreaAnimalIds).toHaveLength(30);
    expect(new Set(allAreaAnimalIds)).toEqual(
      new Set(adoptedAnimals.map(({ id }) => id)),
    );
    expect(allAreaAnimalIds.slice(8, 11)).toEqual([
      "kyoto-serval",
      "kyoto-l-lynx",
      "kyoto-p-bengalensis",
    ]);
  });

  it("重複と未確定を除き、別名を同じ動物として数える", () => {
    const groupIds = [
      "giraffe",
      "kyoto-p-ruber",
      "kyoto-p-chilensis",
      "giraffe",
      null,
      undefined,
      "unknown",
      "sheep",
    ];
    expect([...distinctAnimals(groupIds)]).toEqual([
      "giraffe",
      "kyoto-p-chilensis",
      "goat",
    ]);
    expect([...distinctAnimals(groupIds, zooAreas[0])]).toEqual([
      "giraffe",
      "kyoto-p-chilensis",
    ]);
    expect(areaForAnimal("sheep")?.name).toBe("おとぎの国");
    expect(areaForAnimal("unknown")).toBeUndefined();
  });

  it("全30種で対応するシルエットSVGを使う", () => {
    for (const id of allAreaAnimalIds) {
      const path = albumSilhouetteForAnimal(id);
      expect(path, id).toBe(`illustrations/album/${id}.svg`);
      expect(
        existsSync(new URL(`../../public/${path}`, import.meta.url)),
        id,
      ).toBe(true);
    }
    expect(albumSilhouetteForAnimal("unknown")).toBeUndefined();
  });
});

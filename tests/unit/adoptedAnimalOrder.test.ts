import { expect, test } from "vitest";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { ZooMap } from "../../src/components/ZooMap";
import { adoptedAnimalNumber } from "../../src/content/adoptedAnimals";
import { adoptedGroups } from "../../src/content/groups";
import { compareObservationAnimals } from "../../src/content/observationAnimalOrder";
import { ReplicaGallery } from "../../src/replica/ReplicaGallery";

test("採用動物の一覧をエリア別の通し番号順にし、未採用の枠を詰めない", () => {
  expect(adoptedGroups.map(({ number, id }) => [number, id])).toEqual([
    [1, "meerkat"],
    [2, "giraffe"],
    [3, "kyoto-h-cristata"],
    [4, "kyoto-g-eremita"],
    [5, "kyoto-n-meleagris"],
    [6, "kyoto-p-chilensis"],
    [7, "fennec"],
    [8, "hippo"],
    [9, "kyoto-l-lynx"],
    [10, "kyoto-p-bengalensis"],
    [11, "kyoto-serval"],
    // 12: no fourth cat in the adopted roster
    [13, "badger"],
    [14, "bear"],
    [15, "deer"],
    [16, "elephant"],
    [17, "tapir"],
    [18, "hyrax"],
    [19, "kyoto-g-senegalensis"],
    [20, "kyoto-c-didactylus"],
    [21, "kyoto-p-giganteus"],
    [22, "mandrill"],
    [23, "gibbon"],
    [24, "lemur"],
    [25, "gorilla"],
    [26, "capuchin"],
    [27, "macaque"],
    [28, "bush-dog"],
    [29, "donkey"],
    [30, "goat"],
    [31, "kyoto-a-fulgens"],
  ]);
  expect(adoptedAnimalNumber("sheep")).toBe(30);
  expect(adoptedAnimalNumber("kyoto-p-ruber")).toBe(6);
  expect(adoptedAnimalNumber("kyoto-p-roseus")).toBe(6);
  expect(adoptedAnimalNumber("zebra")).toBeUndefined();
});

test("保存カードは同じ通し番号順に並び、古い形式のカードも読める", () => {
  const records = [
    { id: "unidentified", createdAt: "2026-12-01" },
    { id: "name-only", animalName: "ツキノワグマ", createdAt: "2026-11-20" },
    { id: "older", groupId: "giraffe", createdAt: "2026-11-19" },
    { id: "task-only", taskId: "giraffe", createdAt: "2026-11-21" },
    { id: "old-species", groupId: "zebra", createdAt: "2026-11-22" },
    { id: "alias", groupId: "sheep", createdAt: "2026-11-23" },
  ];
  expect(records.sort(compareObservationAnimals).map(({ id }) => id)).toEqual([
    "task-only",
    "older",
    "name-only",
    "alias",
    "unidentified",
    "old-species",
  ]);
});

test("マイギャラリーのカードは保存時刻をまたいで通し番号順に描画される", () => {
  const sketch = "data:image/png;base64,";
  const markup = renderToStaticMarkup(
    createElement(ReplicaGallery, {
      records: [
        { id: "late-number", groupId: "goat", createdAt: "2026-11-30", sketch },
        {
          id: "early-number",
          groupId: "giraffe",
          createdAt: "2026-11-29",
          sketch,
        },
      ],
      onBack: () => {},
      onCamera: () => {},
    }),
  );
  expect(
    [...markup.matchAll(/data-record-id="([^"]+)"/g)].map((match) => match[1]),
  ).toEqual(["early-number", "late-number"]);
  expect(
    [...markup.matchAll(/class="animal-number"[^>]*>(\d+)</g)].map(
      (match) => match[1],
    ),
  ).toEqual(["2", "30"]);
});

test("思い出マップは番号順の座標を使い、12番の位置を空ける", () => {
  const markup = renderToStaticMarkup(createElement(ZooMap, { drawings: [] }));
  const pins = Array.from(
    markup.matchAll(
      /class="zoo-pin" style="left:([\d.]+)%;top:([\d.]+)%"[^>]*>(\d+)</g,
    ),
    ([, x, y, number]) => ({
      x: Number(x),
      y: Number(y),
      number: Number(number),
    }),
  );
  expect(pins.map(({ number }) => number)).toEqual(
    adoptedGroups.map(({ number }) => number),
  );
  const [first, second] = pins;
  expect(second.x).toBeGreaterThan(first.x);
  expect(second.y).toBe(first.y);
  expect(pins[5].y).toBeGreaterThan(first.y);
  expect(pins[10].number).toBe(11);
  expect(pins[11].number).toBe(13);
  expect(pins[11].x - pins[10].x).toBe(40);
  expect(pins[11].y).toBe(pins[10].y);
});

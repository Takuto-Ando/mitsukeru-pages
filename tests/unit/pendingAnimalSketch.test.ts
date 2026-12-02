import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { expect, test } from "vitest";
import { adoptedAnimals } from "../../src/content/adoptedAnimals";
import { adoptedGroups } from "../../src/content/groups";
import { ReplicaPhotoReview } from "../../src/replica/ReplicaPhotoReview";

test("素材待ち4種はエリア順に並び、写真確認で描画を開始できない", () => {
  const pending = adoptedAnimals.filter(({ pendingSketch }) => pendingSketch);
  const idsInArea = (area: string) =>
    adoptedAnimals.filter((animal) => animal.area === area).map(({ id }) => id);
  expect(pending.map(({ id, reading }) => [id, reading])).toEqual([
    ["meerkat", "みーあきゃっと"],
    ["kyoto-h-cristata", "たてがみやまあらし"],
    ["fennec", "ふぇねっく"],
    ["hippo", "かば"],
  ]);
  expect(idsInArea("ゾウの森")).toEqual([
    "meerkat",
    "fennec",
    "elephant",
    "tapir",
  ]);
  expect(idsInArea("アフリカの草原")).toEqual([
    "giraffe",
    "kyoto-h-cristata",
    "kyoto-g-eremita",
    "kyoto-n-meleagris",
    "kyoto-p-chilensis",
    "hippo",
  ]);
  for (const { id, pendingSketch } of pending) {
    const group = adoptedGroups.find((animal) => animal.id === id);
    const markup = renderToStaticMarkup(
      createElement(ReplicaPhotoReview, {
        sample: false,
        saved: false,
        group,
        choices: adoptedGroups,
        sketchPending: !!pendingSketch,
        figmaFlow: "regular",
        onSelect() {},
        onRetake() {},
        onConfirm() {},
      }),
    );
    expect(markup).toContain("replica-animal-silhouette");
    expect(markup).toContain('aria-label="スケッチ準備中" disabled=""');
  }
});

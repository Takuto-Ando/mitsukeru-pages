import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { adoptedAnimals } from "../../src/content/adoptedAnimals";
import { completionForNewAnimal } from "../../src/replica/areaCompletion";
import type { ReplicaRecord } from "../../src/replica/ReplicaGallery";
import {
  loadPendingReplicaShares,
  saveReplicaRecord,
  saveReplicaSketch,
} from "../../src/replica/storage";
import { installFakeIndexedDb, resetFakeIndexedDb } from "./fakeIndexedDb";

const roster = adoptedAnimals.map(({ id }) => id);

function sketch(groupId: string, id = groupId): ReplicaRecord {
  return {
    id,
    createdAt: "2026-11-29T00:00:00.000Z",
    groupId,
    sketch: "data:image/png;base64,AAAA",
  };
}

beforeEach(() => {
  resetFakeIndexedDb();
  vi.stubGlobal("indexedDB", installFakeIndexedDb());
});

afterEach(() => vi.unstubAllGlobals());

test("採用動物はどの枠を最後に保存しても全エリア達成になる", () => {
  for (const id of roster)
    expect(
      completionForNewAnimal(
        id,
        new Set(roster.filter((other) => other !== id)),
      ),
      id,
    ).toMatchObject({ allAreas: true });
});

test("写真のみの記録は数えず、同時保存と描き直しでもお祝いは1回", async () => {
  await saveReplicaRecord(sketch("elephant"));
  await saveReplicaRecord({
    ...sketch("hyrax"),
    sketch: undefined,
    photo: "data:image/jpeg;base64,AAAA",
  });
  const queue = "test-queue";
  const results = await Promise.all([
    saveReplicaSketch(sketch("tapir"), queue),
    saveReplicaSketch(sketch("hyrax"), queue),
  ]);
  expect(results.filter(Boolean)).toEqual([
    { areaName: "ゾウの森", allAreas: false },
  ]);
  expect(await loadPendingReplicaShares(queue)).toHaveLength(2);
  expect(await saveReplicaSketch(sketch("hyrax"))).toBeUndefined();
  expect(await saveReplicaSketch(sketch("hyrax", "another"))).toBeUndefined();
});

test("旧IDと課題IDが残る記録を含めて最後のエリアを判定する", async () => {
  for (const id of roster) {
    if (id === "giraffe") continue;
    const entry = sketch(
      id === "goat"
        ? "sheep"
        : id === "kyoto-p-chilensis"
          ? "kyoto-p-ruber"
          : id,
    );
    if (id === "hippo") {
      entry.groupId = undefined;
      entry.taskId = "hippo";
    }
    await saveReplicaRecord(entry);
  }
  expect(await saveReplicaSketch(sketch("giraffe"))).toEqual({
    areaName: "アフリカの草原",
    allAreas: true,
  });
});

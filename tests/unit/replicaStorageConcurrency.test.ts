import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { installFakeIndexedDb, resetFakeIndexedDb } from "./fakeIndexedDb";
import {
  claimReplicaShare,
  finishReplicaShare,
  identifyReplicaPhoto,
  loadPendingReplicaShares,
  loadReplicaRecord,
  loadReplicaRecords,
  migrateReplicaShareQueue,
  registerReplicaPhoto,
  saveReplicaRecord,
} from "../../src/replica/storage";
import type { ReplicaRecord } from "../../src/replica/ReplicaGallery";
import { prepareReplicaShare } from "../../src/future/sharePayload";

// C3: cross-tab / repeated-operation checks for the replica gallery store
// and its share outbox. Two callers in these tests stand in for two tabs:
// storage opens a fresh connection per call and the fake database serializes
// transactions in creation order, like a real browser database.
const QUEUE = "zooketch-share-queue-v1";
const PHOTO_QUEUE = "zooketch-photo-share-queue-v1";
const photoBlob = new Blob([Buffer.from("/9j/4AA=", "base64")], { type: "image/jpeg" });

function record(id: string, extra: Partial<ReplicaRecord> = {}): ReplicaRecord {
  return {
    id,
    createdAt: "2026-11-29T00:00:00.000Z",
    photo: "data:image/jpeg;base64,AAAA",
    sketch: "data:image/png;base64,BBBB",
    taskId: "giraffe",
    groupId: "giraffe",
    animalName: "キリン",
    ...extra,
  };
}

async function seedPending(id = "rec-1") {
  await saveReplicaRecord(record(id, { photoBlob }), QUEUE);
  const [pending] = await loadPendingReplicaShares(QUEUE);
  expect(pending?.id).toBe(id);
  return pending;
}

beforeEach(() => {
  resetFakeIndexedDb();
  vi.stubGlobal("indexedDB", installFakeIndexedDb());
});

afterEach(() => {
  vi.unstubAllGlobals();
});

it("同時に登録した同じ動物は順に難易度が進み、同じ写真を再処理しても進まない", async () => {
  await saveReplicaRecord(
    record("old", { groupId: undefined, taskId: "giraffe-hoof" }),
  );
  const captures = ["first", "second", "third"];
  for (const id of captures) {
    await saveReplicaRecord(
      record(id, {
        sketch: undefined,
        createdAt: "2026-11-30T00:00:00.000Z",
        taskId: "giraffe-horns",
      }),
    );
  }
  const details = {
    groupId: "giraffe",
    taskId: "giraffe-hoof",
    difficulty: 1,
  } as const;
  const [first, second] = await Promise.all([
    registerReplicaPhoto("first", details),
    registerReplicaPhoto("second", details),
  ]);
  expect(first).toMatchObject({ taskId: "giraffe", difficulty: 2 });
  expect(second).toMatchObject({ taskId: "giraffe-horns", difficulty: 3 });
  expect(await registerReplicaPhoto("first", details)).toEqual(first);

  const third = await registerReplicaPhoto("third", details);
  expect(third).toMatchObject({ taskId: "giraffe-hoof", difficulty: 1 });
  expect(await loadReplicaRecord("third")).toMatchObject({
    ...third,
    photo: "data:image/jpeg;base64,AAAA",
  });
});

describe("保存と送信マーカーの二重処理", () => {
  it("同じ記録を同時に2回保存しても送信待ちは1件だけ", async () => {
    await Promise.all([
      saveReplicaRecord(record("rec-1", { photoBlob }), QUEUE),
      saveReplicaRecord(record("rec-1", { photoBlob }), QUEUE),
    ]);
    expect(await loadReplicaRecords()).toHaveLength(1);
    expect(await loadPendingReplicaShares(QUEUE)).toHaveLength(1);
  });

  it("写真と絵を同時に保存しても同じIDで1件だけ提出待ちにする", async () => {
    const capture = record("12345678-capture", {
      taskId: "giraffe-lashes",
      photoBlob,
    });
    await Promise.all([
      saveReplicaRecord(capture, QUEUE),
      saveReplicaRecord(capture, QUEUE),
    ]);
    const saved = await loadReplicaRecord(capture.id);
    expect(saved?.photo).toBeUndefined();
    expect(saved?.photoBlob?.type).toBe("image/jpeg");
    expect(await loadPendingReplicaShares(PHOTO_QUEUE)).toEqual([]);
    expect(await loadPendingReplicaShares(QUEUE)).toMatchObject([{ id: capture.id }]);
    expect(await prepareReplicaShare(capture.id, "")).toMatchObject({
      id: capture.id,
      photoBase64: "/9j/4AA=",
    });
  });

  it("図だけ、写真だけ、見本写真は端末に残し、実写がそろった記録だけ送信待ちになる", async () => {
    const taskId = "giraffe-lashes";
    await saveReplicaRecord(record("old", { taskId, photo: undefined }), QUEUE);
    await saveReplicaRecord(record("photo-only", { taskId, photoBlob, sketch: undefined }), QUEUE);
    await saveReplicaRecord(record("sample", { taskId, photoBlob, samplePhoto: true }), QUEUE);
    await saveReplicaRecord(
      record("url", { taskId, photo: "https://example.org/animal.jpg" }),
      QUEUE,
    );
    expect(await loadPendingReplicaShares(PHOTO_QUEUE)).toEqual([]);
    expect(await loadPendingReplicaShares(QUEUE)).toEqual([]);
    expect(await loadReplicaRecords()).toHaveLength(4);
    for (const id of ["old", "photo-only", "sample", "url"])
      expect(await prepareReplicaShare(id, "")).toBeUndefined();
    await saveReplicaRecord(record("old", { taskId, photoBlob }), QUEUE);
    expect(await loadPendingReplicaShares(QUEUE)).toMatchObject([{ id: "old" }]);
  });

  it("旧キューの移行を同時に2回行っても送信待ちは重複しない", async () => {
    await saveReplicaRecord(record("rec-1"));
    const [first, second] = await Promise.all([
      migrateReplicaShareQueue(QUEUE, ["rec-1"]),
      migrateReplicaShareQueue(QUEUE, ["rec-1"]),
    ]);
    expect(first).toEqual(["rec-1"]);
    expect(second).toEqual(["rec-1"]);
    expect(await loadPendingReplicaShares(QUEUE)).toHaveLength(1);
  });

  it("送信済みの記録を再保存しても送信待ちに戻らない", async () => {
    await seedPending();
    const claim = await claimReplicaShare("rec-1", 1_000);
    expect(claim).toBeDefined();
    await finishReplicaShare(claim!, true, 2_000);
    expect(await loadPendingReplicaShares(QUEUE)).toHaveLength(0);
    await saveReplicaRecord(record("rec-1", { photoBlob }), QUEUE);
    expect(await loadPendingReplicaShares(QUEUE)).toHaveLength(0);
  });

  it("選んだ記録だけ明示的に再送でき、送信中のリースを上書きしない", async () => {
    await seedPending();
    const now = Date.now();
    const claim = await claimReplicaShare("rec-1", now);
    const capture = record("rec-1", { photoBlob });
    await saveReplicaRecord(capture, QUEUE, { resend: true });
    expect((await loadPendingReplicaShares(QUEUE))[0].leaseUntil).toBe(claim!.leaseUntil);
    await finishReplicaShare(claim!, true, now);
    await saveReplicaRecord(capture, QUEUE, { resend: true });
    expect(await loadPendingReplicaShares(QUEUE)).toMatchObject([
      { id: capture.id, attempts: 0 },
    ]);
  });
});

describe("送信リースのタブ競合", () => {
  it("同じ送信待ちを同時に claim できるのは片方だけ", async () => {
    await seedPending();
    const [a, b] = await Promise.all([
      claimReplicaShare("rec-1", 10_000),
      claimReplicaShare("rec-1", 10_000),
    ]);
    const winners = [a, b].filter((claim) => claim !== undefined);
    expect(winners).toHaveLength(1);
    expect(winners[0]?.leaseUntil).toBe(10_000 + 40_000);
  });

  it("リース有効中は claim できず、期限を過ぎれば引き継げる", async () => {
    await seedPending();
    const first = await claimReplicaShare("rec-1", 0);
    expect(first).toBeDefined();
    expect(await claimReplicaShare("rec-1", 39_999)).toBeUndefined();
    const takeover = await claimReplicaShare("rec-1", 40_000);
    expect(takeover?.leaseUntil).toBe(80_000);
  });

  it("期限切れで引き継がれた古い claim の finish は状態を変えない", async () => {
    await seedPending();
    const stale = await claimReplicaShare("rec-1", 0);
    const current = await claimReplicaShare("rec-1", 40_000);
    expect(current).toBeDefined();
    expect(await finishReplicaShare(stale!, true, 41_000)).toBeUndefined();
    const [pending] = await loadPendingReplicaShares(QUEUE);
    expect(pending?.leaseUntil).toBe(80_000);
    const done = await finishReplicaShare(current!, true, 42_000);
    expect(done?.state).toBe("sent");
    expect(await loadPendingReplicaShares(QUEUE)).toHaveLength(0);
  });

  it("同じ claim の finish を2回適用しても試行回数は二重に増えない", async () => {
    await seedPending();
    const claim = await claimReplicaShare("rec-1", 0);
    const failed = await finishReplicaShare(claim!, false, 1_000);
    expect(failed?.attempts).toBe(1);
    expect(failed?.retryAt).toBe(1_000 + 2_000);
    expect(await finishReplicaShare(claim!, false, 1_500)).toBeUndefined();
    const [pending] = await loadPendingReplicaShares(QUEUE);
    expect(pending?.attempts).toBe(1);
  });
});

describe("同じ記録への同時編集", () => {
  it("動物名の確定と写真の再保存が重なっても壊れた記録にならない", async () => {
    await saveReplicaRecord(record("rec-1"));
    const details = {
      groupId: "hippo",
      taskId: "hippo",
      animalName: "カバ",
      photoDescription: "説明",
    };
    const [identified, saved] = await Promise.all([
      identifyReplicaPhoto("rec-1", details),
      saveReplicaRecord(record("rec-1", { photo: "data:image/jpeg;base64,CCCC" })),
    ]);
    expect(saved).toBeDefined();
    const final = await loadReplicaRecord("rec-1");
    expect(final?.photo).toBeDefined();
    // The two writes are whole-record writes serialized by the database:
    // the result must be one coherent version, never a torn mix.
    const coherent =
      (final?.groupId === "hippo" &&
        final?.photo === "data:image/jpeg;base64,AAAA") ||
      (final?.groupId === "giraffe" &&
        final?.photo === "data:image/jpeg;base64,CCCC");
    expect(coherent).toBe(true);
    expect(identified === undefined || identified.photo).toBeDefined();
  });

  it("別々の記録の同時保存は両方残る", async () => {
    await Promise.all([
      saveReplicaRecord(record("rec-1", { photoBlob }), QUEUE),
      saveReplicaRecord(record("rec-2", { photoBlob }), QUEUE),
    ]);
    expect(await loadReplicaRecords()).toHaveLength(2);
    expect(await loadPendingReplicaShares(QUEUE)).toHaveLength(2);
  });
});

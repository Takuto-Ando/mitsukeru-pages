import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  FakeRequest,
  installFakeIndexedDb,
  resetFakeIndexedDb,
} from "./fakeIndexedDb";
import {
  claimReplicaShare,
  finishReplicaShare,
  identifyReplicaPhoto,
  loadPendingReplicaShares,
  loadReplicaRecord,
  loadReplicaRecords,
  migrateReplicaShareQueue,
  saveReplicaRecord,
} from "../../src/replica/storage";
import type { ReplicaRecord } from "../../src/replica/ReplicaGallery";

// C3: cross-tab / repeated-operation checks for the replica gallery store
// and its share outbox. Two callers in these tests stand in for two tabs:
// storage opens a fresh connection per call and the fake database serializes
// transactions in creation order, like a real browser database.
const QUEUE = "zooketch-share-queue-v1";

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
  await saveReplicaRecord(record(id), QUEUE);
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

describe("保存と送信マーカーの二重処理", () => {
  it("同じ記録を同時に2回保存しても送信待ちは1件だけ", async () => {
    await Promise.all([
      saveReplicaRecord(record("rec-1"), QUEUE),
      saveReplicaRecord(record("rec-1"), QUEUE),
    ]);
    expect((await loadReplicaRecords()).records).toHaveLength(1);
    expect(await loadPendingReplicaShares(QUEUE)).toHaveLength(1);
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
    await saveReplicaRecord(record("rec-1"), QUEUE);
    expect(await loadPendingReplicaShares(QUEUE)).toHaveLength(0);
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
      saveReplicaRecord(
        record("rec-1", { photo: "data:image/jpeg;base64,CCCC" }),
      ),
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
      saveReplicaRecord(record("rec-1"), QUEUE),
      saveReplicaRecord(record("rec-2"), QUEUE),
    ]);
    expect((await loadReplicaRecords()).records).toHaveLength(2);
    expect(await loadPendingReplicaShares(QUEUE)).toHaveLength(2);
  });
});

describe("既存のギャラリー記録の読み込み", () => {
  it("正常な旧レコードと、画像を取り出せる破損レコードを返す", async () => {
    const old = record("old", { photo: undefined });
    const damaged = {
      ...record("damaged"),
      createdAt: null,
      strokes: [[null]],
      strokeStyles: {},
      description: {},
    } as unknown as ReplicaRecord;
    await Promise.all([
      saveReplicaRecord(old),
      saveReplicaRecord(damaged),
      saveReplicaRecord(
        record("no-image", { photo: undefined, sketch: undefined }),
      ),
    ]);

    const result = await loadReplicaRecords();
    expect(result.damaged).toBe(true);
    expect(result.records).toHaveLength(2);
    expect(result.records).toContainEqual(old);
    const recovered = await loadReplicaRecord("damaged");
    expect(recovered).toMatchObject({
      createdAt: "",
      photo: damaged.photo,
      sketch: damaged.sketch,
    });
    expect(recovered?.strokes).toBeUndefined();
    expect(recovered?.strokeStyles).toBeUndefined();
    expect(recovered?.description).toBeUndefined();
    expect(await loadReplicaRecord("no-image")).toBeUndefined();
  });

  it("put が成功しても容量不足でトランザクションが中断したら保存は失敗する", async () => {
    const write = new FakeRequest<string>();
    write.result = "rec-1";
    const transaction = {
      objectStore: () => ({ put: () => write }),
      error: new DOMException("Storage full", "QuotaExceededError"),
      onabort: null as (() => void) | null,
    };
    const storeOpened = new FakeRequest();
    const close = vi.fn();
    storeOpened.result = { transaction: () => transaction, close };
    vi.stubGlobal("indexedDB", { open: () => storeOpened });
    const onSaved = vi.fn();
    const saving = saveReplicaRecord(record("rec-1")).then(onSaved);
    storeOpened.onsuccess?.();
    await Promise.resolve();
    write.onsuccess?.();
    expect(onSaved).not.toHaveBeenCalled();
    const rejected = expect(saving).rejects.toBe(transaction.error);
    transaction.onabort?.();
    await rejected;
    expect(onSaved).not.toHaveBeenCalled();
    expect(close).toHaveBeenCalledOnce();
  });
});

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { installFakeIndexedDb, resetFakeIndexedDb } from "./fakeIndexedDb";
import {
  loadPendingReplicaShares,
  saveReplicaRecord,
} from "../../src/replica/storage";
import type { ReplicaRecord } from "../../src/replica/ReplicaGallery";

// C3: the share queue flush must not deliver the same sketch twice, neither
// when flush is re-entered in one tab nor when two tabs flush at once.
// Two imports of the share module stand in for two tabs: module-level flush
// state is per tab, while the IndexedDB outbox and its lease are shared.
const QUEUE = "zooketch-share-queue-v1";
const CONFIG_KEY = "zooketch-share-v1";

const fetchCalls: string[] = [];
let releaseFetch: (() => void) | undefined;

async function importShare() {
  vi.resetModules();
  return import("../../src/future/share");
}

beforeEach(() => {
  resetFakeIndexedDb();
  vi.stubGlobal("indexedDB", installFakeIndexedDb());
  const store = new Map<string, string>();
  vi.stubGlobal("localStorage", {
    getItem: (key: string) => store.get(key) ?? null,
    setItem: (key: string, value: string) => void store.set(key, value),
    removeItem: (key: string) => void store.delete(key),
    clear: () => store.clear(),
  });
  vi.stubGlobal("navigator", { onLine: true });
  localStorage.setItem(
    CONFIG_KEY,
    JSON.stringify({
      consent: true,
      endpoint: "https://relay.example/",
      token: "test",
    }),
  );
  fetchCalls.length = 0;
  releaseFetch = undefined;
  vi.stubGlobal(
    "fetch",
    vi.fn((_url: string, init: { body: string }) => {
      fetchCalls.push(JSON.parse(init.body).id as string);
      return new Promise((resolve) => {
        releaseFetch = () =>
          resolve({ ok: true, status: 200, type: "basic" });
      });
    }),
  );
});

afterEach(() => {
  vi.unstubAllGlobals();
});

async function seedSketch(id = "rec-1") {
  const record: ReplicaRecord = {
    id,
    createdAt: "2026-11-29T00:00:00.000Z",
    sketch: "data:image/png;base64,BBBB",
    taskId: "giraffe",
    groupId: "giraffe",
    animalName: "キリン",
  };
  await saveReplicaRecord(record, QUEUE);
}

describe("送信キューの二重処理", () => {
  it("同じタブで flush を重ねて呼んでも送信は1回だけ", async () => {
    await seedSketch();
    const share = await importShare();
    const first = share.flushShareQueue();
    const second = share.flushShareQueue();
    await vi.waitFor(() => expect(fetchCalls).toHaveLength(1));
    releaseFetch!();
    await Promise.all([first, second]);
    // The re-entrant call schedules one more pass, but the outbox entry is
    // already sent, so nothing is delivered again.
    await new Promise((resolve) => setTimeout(resolve, 50));
    expect(fetchCalls).toEqual(["rec-1"]);
    expect(await loadPendingReplicaShares(QUEUE)).toHaveLength(0);
  });

  it("2つのタブが同時に flush しても送信は1回だけ", async () => {
    await seedSketch();
    const tabA = await importShare();
    const tabB = await importShare();
    const flushingA = tabA.flushShareQueue();
    await vi.waitFor(() => expect(fetchCalls).toHaveLength(1));
    // Tab B runs while tab A holds the lease and the request is in flight.
    await expect(tabB.flushShareQueue()).resolves.toBe(0);
    expect(fetchCalls).toEqual(["rec-1"]);
    releaseFetch!();
    await expect(flushingA).resolves.toBe(1);
    expect(fetchCalls).toEqual(["rec-1"]);
    expect(await loadPendingReplicaShares(QUEUE)).toHaveLength(0);
  });
});

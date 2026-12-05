import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { installFakeIndexedDb, resetFakeIndexedDb } from "./fakeIndexedDb";
import { putValue } from "../../src/notebook/database";
import { observationMetadata } from "../../src/notebook/storage";
import {
  claimReplicaShare,
  finishReplicaShare,
  loadPendingReplicaShares,
  loadReplicaRecord,
  migrateReplicaShareQueue,
  saveReplicaRecord,
} from "../../src/replica/storage";
import type { ReplicaRecord } from "../../src/replica/ReplicaGallery";

// C3 protects the replica outbox against duplicate sends, both within one
// tab and across tabs.
// Two imports of the share module stand in for two tabs: module-level flush
// state is per tab, while the IndexedDB outbox and its lease are shared.
const QUEUE = "zooketch-share-queue-v1";
const CONFIG_KEY = "zooketch-share-v1";
const photoBase64 = "/9j/4AA=";
const photoBytes = Uint8Array.from(Buffer.from(photoBase64, "base64"));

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
        releaseFetch = () => resolve({ ok: true, status: 200, type: "basic" });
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
    photoBlob: new Blob([photoBytes], { type: "image/jpeg" }),
    taskId: "goat",
    groupId: "goat",
    animalName: "ヤギ",
  };
  await saveReplicaRecord(record, QUEUE);
}

async function seedLegacyPhotoShares(recordIds: string[]) {
  const database = await new Promise<IDBDatabase>((resolve, reject) => {
    const request = indexedDB.open("zooketch-figma-replica", 2);
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
  try {
    await new Promise<void>((resolve, reject) => {
      const tx = database.transaction("shareOutbox", "readwrite");
      for (const id of recordIds) {
        tx.objectStore("shareOutbox").put({
          id: `photo:${id}`,
          queue: "zooketch-photo-share-queue-v1",
          state: "pending",
          retryAt: 0,
          attempts: 0,
          photo: { recordId: id, submissionId: `old-photo-${id}` },
        });
      }
      tx.oncomplete = () => resolve();
      tx.onabort = () => reject(tx.error);
    });
  } finally {
    database.close();
  }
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

  it("旧ノートの送信待ちは2タブから同じ記録IDでPOSTされ、送信済み履歴は1件になる", async () => {
    const record = observationMetadata({
      id: "legacy-rec-1",
      createdAt: "2026-11-29T00:00:00.000Z",
      groupId: "goat",
      strokes: [
        [
          { x: 10, y: 20 },
          { x: 12, y: 22 },
        ],
      ],
      outcome: "correct",
    });
    await putValue("observations", {
      ...record,
      ownPng: Uint8Array.from([137, 80, 78, 71, 13, 10, 26, 10]),
      photoBlob: photoBytes,
    });
    localStorage.setItem(
      QUEUE,
      JSON.stringify({ pending: [record.id], sent: [] }),
    );

    let reply!: (response: Response) => void;
    const inFlight = new Promise<Response>((resolve) => {
      reply = resolve;
    });
    const post = vi.fn((_url: string, _init: RequestInit) => inFlight);
    vi.stubGlobal("fetch", post);
    const tabA = await importShare();
    const tabB = await importShare();
    const flushing = Promise.all([
      tabA.flushShareQueue(),
      tabB.flushShareQueue(),
    ]);

    try {
      await vi.waitFor(() => expect(post).toHaveBeenCalledTimes(2));
    } finally {
      reply(new Response(null, { status: 200 }));
      await flushing;
    }

    // GAS identifies an already saved PNG by creation time, animal and the
    // first eight characters of the record ID. Both POSTs carry the same key.
    const [first, second] = post.mock.calls;
    expect(first[0]).toBe("https://relay.example/");
    expect(first[1].method).toBe("POST");
    expect(JSON.parse(String(first[1].body))).toMatchObject({
      id: record.id,
      createdAt: record.createdAt,
      animalName: record.animalName,
      photoBase64,
    });
    expect(second[0]).toBe(first[0]);
    expect(second[1].method).toBe("POST");
    expect(second[1].body).toBe(first[1].body);
    await expect(flushing).resolves.toEqual([1, 1]);
    expect(JSON.parse(localStorage.getItem(QUEUE)!)).toEqual({
      pending: [],
      sent: [record.id],
    });
    await expect(tabB.flushShareQueue()).resolves.toBe(0);
    expect(post).toHaveBeenCalledTimes(2);
  });
});

describe("本番中継の送信確認", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.useRealTimers();
  });

  it("年齢確認の初期チェックと送信許可を分け、保存済みの選択を引き継ぐ", async () => {
    vi.stubEnv("PROD", true);
    vi.stubEnv("VITE_LEGACY_EDITIONS", undefined);
    vi.stubEnv("VITE_LOCAL_SHARE_CONSENT", undefined);
    vi.stubGlobal("location", new URL("https://zooketch.pages.dev/"));
    localStorage.removeItem(CONFIG_KEY);
    const share = await importShare();

    expect(share.initialResearchShareConsent()).toBe(true);
    expect(share.replicaShareDestination()).toBeUndefined();
    expect(localStorage.getItem(CONFIG_KEY)).toBeNull();

    for (const choice of [false, true]) {
      share.saveShareConfig({ ...share.loadShareConfig(), consent: choice });
      expect(share.initialResearchShareConsent()).toBe(choice);
      expect(share.loadShareConfig().consent).toBe(choice);
    }

    localStorage.setItem(CONFIG_KEY, JSON.stringify({ consent: true }));
    expect(share.initialResearchShareConsent()).toBe(false);
    expect(share.replicaShareDestination()).toBeUndefined();

    localStorage.setItem(
      CONFIG_KEY,
      JSON.stringify({ consent: true, photoConsent: true }),
    );
    expect(share.initialResearchShareConsent()).toBe(true);
  });

  it("旧写真キューは元の絵が送信待ちのときだけ1件にまとめる", async () => {
    vi.stubEnv("PROD", true);
    vi.stubEnv("VITE_LEGACY_EDITIONS", undefined);
    vi.stubEnv("VITE_LOCAL_SHARE_CONSENT", undefined);
    vi.stubGlobal("location", new URL("https://zooketch.pages.dev/"));
    const share = await importShare();
    share.saveShareConfig({ ...share.loadShareConfig(), consent: true });
    const record: ReplicaRecord = {
      id: "paired",
      createdAt: "2026-11-29T00:00:00.000Z",
      photo: "data:image/jpeg;base64,/9j/4AA=",
      sketch: "data:image/png;base64,BBBB",
      taskId: "goat",
      groupId: "goat",
      animalName: "ヤギ",
    };
    await saveReplicaRecord(record);
    const alreadySent = { ...record, id: "sent" };
    await saveReplicaRecord(alreadySent);
    await migrateReplicaShareQueue(QUEUE, [record.id, alreadySent.id]);
    const claim = await claimReplicaShare(alreadySent.id, Date.now());
    await finishReplicaShare(claim!, true, Date.now());
    await saveReplicaRecord({ ...record, id: "photo-only", sketch: undefined }, QUEUE);
    await seedLegacyPhotoShares([record.id, alreadySent.id, "photo-only"]);
    const post = vi.fn<typeof fetch>().mockResolvedValue(new Response(null, { status: 204 }));
    vi.stubGlobal("fetch", post);

    expect(await share.countPendingShares()).toBe(1);
    await expect(share.flushShareQueue()).resolves.toBe(1);
    expect(post).toHaveBeenCalledOnce();
    expect(JSON.parse(String(post.mock.calls[0][1]?.body))).toMatchObject({
      id: record.id,
      pngBase64: "BBBB",
      photoBase64: "/9j/4AA=",
    });
    expect(await share.countPendingShares()).toBe(0);
    expect(await loadReplicaRecord("photo-only")).toHaveProperty("photo", record.photo);
    await saveReplicaRecord(alreadySent, QUEUE);
    await expect(share.flushShareQueue()).resolves.toBe(0);
    expect(post).toHaveBeenCalledOnce();
  });

  it("古い図だけの送信待ちを残しつつ、次のペアを止めない", async () => {
    await seedSketch();
    const sketch = (await loadReplicaRecord("rec-1"))!;
    await saveReplicaRecord({ ...sketch, id: "old-sketch", photoBlob: undefined });
    await migrateReplicaShareQueue(QUEUE, ["old-sketch"]);
    const post = vi.fn<typeof fetch>().mockResolvedValue(new Response(null, { status: 204 }));
    vi.stubGlobal("fetch", post);
    const share = await importShare();

    await expect(share.flushShareQueue()).resolves.toBe(1);
    expect(post).toHaveBeenCalledOnce();
    expect(JSON.parse(String(post.mock.calls[0][1]?.body))).toMatchObject({
      id: "rec-1",
      pngBase64: "BBBB",
      photoBase64,
    });
    expect(await loadPendingReplicaShares(QUEUE)).toMatchObject([
      { id: "old-sketch", retryAt: 0, attempts: 0, leaseUntil: undefined },
    ]);
    expect(await loadReplicaRecord("old-sketch")).toHaveProperty("sketch", sketch.sketch);
  });

  it("中継の200では送信待ちを維持し、最初の204で提出を1回だけ計測する", async () => {
    vi.stubEnv("PROD", true);
    vi.stubEnv("VITE_LEGACY_EDITIONS", undefined);
    vi.stubEnv("VITE_LOCAL_SHARE_CONSENT", undefined);
    vi.useFakeTimers();
    const now = Date.now();
    const site = new URL("https://zooketch.pages.dev/");
    vi.stubGlobal("location", site);
    vi.stubGlobal("window", { location: site, setTimeout });
    const post = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(new Response(null, { status: 200 }))
      .mockResolvedValue(new Response(null, { status: 204 }));
    vi.stubGlobal("fetch", post);
    await seedSketch();

    const share = await importShare();
    expect(share.managedProductionShare).toBe(true);
    expect(share.loadShareConfig().consent).toBe(false);
    share.saveShareConfig({ ...share.loadShareConfig(), consent: true });
    await expect(share.flushShareQueue()).resolves.toBe(0);
    expect(await loadPendingReplicaShares(QUEUE)).toMatchObject([
      { id: "rec-1", state: "pending", attempts: 1, retryAt: now + 2_000 },
    ]);
    await vi.advanceTimersByTimeAsync(1_999);
    expect(post).toHaveBeenCalledTimes(1);

    await vi.advanceTimersByTimeAsync(1);
    expect(post).toHaveBeenCalledTimes(3);
    const [first, retry, beacon] = post.mock.calls;
    expect(first).toEqual([
      "/__zooketch-share",
      expect.objectContaining({ method: "POST", mode: "same-origin" }),
    ]);
    expect(retry[0]).toBe(first[0]);
    expect(retry[1]?.body).toBe(first[1]?.body);
    expect(beacon).toEqual([
      "/api/hit?e=submitted",
      expect.objectContaining({ credentials: "omit", keepalive: true }),
    ]);
    expect(await loadPendingReplicaShares(QUEUE)).toEqual([]);
    await expect(share.flushShareQueue()).resolves.toBe(0);
    expect(post).toHaveBeenCalledTimes(3);

    const sent = (await loadReplicaRecord("rec-1"))!;
    await saveReplicaRecord(sent, QUEUE, { resend: true });
    await expect(share.flushShareQueue()).resolves.toBe(1);
    expect(post).toHaveBeenCalledTimes(4);
    expect(post.mock.calls[3][0]).toBe(first[0]);
  });

  it("写真と絵を同じ提出で再試行し、同意がOFFの間は送らない", async () => {
    vi.stubEnv("PROD", true);
    vi.stubEnv("VITE_LEGACY_EDITIONS", undefined);
    vi.stubEnv("VITE_LOCAL_SHARE_CONSENT", undefined);
    vi.useFakeTimers();
    const site = new URL("https://zooketch.pages.dev/");
    vi.stubGlobal("location", site);
    vi.stubGlobal("window", { location: site, setTimeout });
    const share = await importShare();
    expect(share.replicaShareDestination()).toBeUndefined();
    localStorage.setItem(CONFIG_KEY, JSON.stringify({ consent: true, photoConsent: true }));
    const config = share.loadShareConfig();
    expect(config.consent).toBe(true);
    const photoBase64 = "/9j/4AA=";
    const record = {
      id: "12345678-capture",
      createdAt: "2026-11-29T00:00:00.000Z",
      photoBlob: new Blob([Buffer.from(photoBase64, "base64")], { type: "image/jpeg" }),
      sketch: "data:image/png;base64,BBBB",
      taskId: "goat",
      groupId: "goat",
      animalName: "ヤギ",
      strokes: [[{ x: 5, y: 6 }]],
    };
    await saveReplicaRecord(record, share.replicaShareDestination());
    const post = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(new Response(null, { status: 502 }))
      .mockResolvedValue(new Response(null, { status: 204 }));
    vi.stubGlobal("fetch", post);
    await expect(share.flushShareQueue()).resolves.toBe(0);
    expect(await loadPendingReplicaShares(QUEUE)).toHaveLength(1);
    expect(JSON.parse(String(post.mock.calls[0][1]?.body))).toMatchObject({
      id: record.id,
      groupId: "goat",
      pngBase64: "BBBB",
      photoBase64,
    });
    share.saveShareConfig({ ...config, consent: false });
    await vi.advanceTimersByTimeAsync(2_000);
    expect(post).toHaveBeenCalledTimes(1);
    share.saveShareConfig({ ...config, consent: true });
    await expect(share.flushShareQueue()).resolves.toBe(1);
    expect(post).toHaveBeenCalledTimes(3);
    expect(post.mock.calls[1][1]?.body).toBe(post.mock.calls[0][1]?.body);
    expect(post.mock.calls[2][0]).toBe("/api/hit?e=submitted");
    expect(await loadPendingReplicaShares(QUEUE)).toEqual([]);
  });
});

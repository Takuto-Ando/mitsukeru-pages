import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { installFakeIndexedDb, resetFakeIndexedDb } from "./fakeIndexedDb";
import { putValue } from "../../src/notebook/database";
import { observationMetadata } from "../../src/notebook/storage";
import {
  loadPendingReplicaShares,
  saveReplicaRecord,
} from "../../src/replica/storage";
import type { ReplicaRecord } from "../../src/replica/ReplicaGallery";

// C3 protects the replica outbox against duplicate sends, both within one
// tab and across tabs.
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

  it("旧ノートの送信待ちは2タブから同じ記録IDでPOSTされ、送信済み履歴は1件になる", async () => {
    const record = observationMetadata({
      id: "legacy-rec-1",
      createdAt: "2026-11-29T00:00:00.000Z",
      groupId: "giraffe",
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

  it("中継の200では送信待ちを維持し、再送の204で送信済みにする", async () => {
    vi.stubEnv("PROD", true);
    vi.stubEnv("VITE_LEGACY_EDITIONS", undefined);
    vi.stubEnv("VITE_LOCAL_SHARE_CONSENT", undefined);
    vi.useFakeTimers();
    const now = Date.now();
    const site = new URL("https://zooketch.pages.dev/");
    vi.stubGlobal("location", site);
    vi.stubGlobal("window", { setTimeout });
    const post = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(new Response(null, { status: 200 }))
      .mockResolvedValueOnce(new Response(null, { status: 204 }));
    vi.stubGlobal("fetch", post);
    await seedSketch();

    const share = await importShare();
    expect(share.managedProductionShare).toBe(true);
    await expect(share.flushShareQueue()).resolves.toBe(0);
    expect(await loadPendingReplicaShares(QUEUE)).toMatchObject([
      { id: "rec-1", state: "pending", attempts: 1, retryAt: now + 2_000 },
    ]);
    await vi.advanceTimersByTimeAsync(1_999);
    expect(post).toHaveBeenCalledTimes(1);

    await vi.advanceTimersByTimeAsync(1);
    expect(post).toHaveBeenCalledTimes(2);
    const [first, retry] = post.mock.calls;
    expect(first).toEqual([
      "/__zooketch-share",
      expect.objectContaining({ method: "POST", mode: "same-origin" }),
    ]);
    expect(retry[0]).toBe(first[0]);
    expect(retry[1]?.body).toBe(first[1]?.body);
    expect(await loadPendingReplicaShares(QUEUE)).toEqual([]);
    await expect(share.flushShareQueue()).resolves.toBe(0);
    expect(post).toHaveBeenCalledTimes(2);
  });

  it("写真は明示的同意で絵と別IDで提出し、失敗時も絵は届く", async () => {
    vi.stubEnv("PROD", true);
    vi.stubEnv("VITE_LEGACY_EDITIONS", undefined);
    vi.stubEnv("VITE_LOCAL_SHARE_CONSENT", undefined);
    vi.useFakeTimers();
    vi.stubGlobal("location", new URL("https://zooketch.pages.dev/"));
    vi.stubGlobal("window", { setTimeout });
    vi.stubGlobal("Image", class {
      naturalWidth = 2048;
      naturalHeight = 1024;
      onload?: () => void;
      set src(_source: string) { this.onload?.(); }
    });
    const drawImage = vi.fn();
    const encoded = new Blob([Buffer.from("iVBORw0KGgo=", "base64")], { type: "image/png" });
    const canvas = {
      width: 0,
      height: 0,
      getContext: () => ({ drawImage }),
      toBlob: (finish: BlobCallback) => finish(encoded),
    };
    vi.stubGlobal("document", { createElement: () => canvas });

    const share = await importShare();
    expect(share.replicaPhotoShareDestination()).toBeUndefined();
    const config = share.loadShareConfig();
    share.saveShareConfig({ ...config, photoConsent: true });
    const destination = share.replicaPhotoShareDestination()!;
    const record = {
      id: "12345678-capture",
      createdAt: "2026-11-29T00:00:00.000Z",
      photo: "data:image/jpeg;base64,AAAA",
      sketch: "data:image/png;base64,BBBB",
      taskId: "giraffe",
      groupId: "giraffe",
      animalName: "キリン",
      strokes: [[{ x: 5, y: 6 }]],
    };
    await saveReplicaRecord(record, share.replicaShareDestination(), destination);

    let photoAttempts = 0;
    const post = vi.fn(async (_url: string, init: RequestInit) => {
      const body = JSON.parse(String(init.body));
      const fail = body.kind === "photo" && ++photoAttempts === 1;
      return new Response(null, { status: fail ? 502 : 204 });
    });
    vi.stubGlobal("fetch", post);
    await expect(share.flushShareQueue()).resolves.toBe(1);
    expect(await loadPendingReplicaShares(QUEUE)).toEqual([]);
    expect(await loadPendingReplicaShares(destination)).toHaveLength(1);
    expect(drawImage).toHaveBeenCalledWith(expect.anything(), 0, 0, 1024, 512);

    const bodies = () => post.mock.calls.map(([, init]) => JSON.parse(String(init.body)));
    const firstPhoto = bodies().find((body) => body.kind === "photo");
    expect(firstPhoto).toEqual({
      kind: "photo",
      id: expect.any(String),
      createdAt: record.createdAt,
      animalName: "キリン",
      taskName: "撮影写真",
      groupId: "giraffe",
      pngBase64: "iVBORw0KGgo=",
    });
    expect(firstPhoto.id.slice(0, 8)).not.toBe(record.id.slice(0, 8));

    share.saveShareConfig({ ...config, photoConsent: false });
    await vi.advanceTimersByTimeAsync(2_000);
    expect(post).toHaveBeenCalledTimes(2);
    share.saveShareConfig({ ...config, consent: false, photoConsent: true });
    await expect(share.flushShareQueue()).resolves.toBe(1);
    expect(post).toHaveBeenCalledTimes(3);
    expect(bodies().at(-1)).toEqual(firstPhoto);
    expect(await loadPendingReplicaShares(destination)).toEqual([]);
  });
});

import { afterEach, expect, test, vi } from "vitest";
import {
  buildSharePayload,
  flushShareQueue,
  replicaShareDestination,
  saveShareConfig,
} from "../../src/future/share";
import { observationMetadata } from "../../src/notebook/storage";
import { saveReplicaRecord } from "../../src/replica/storage";
import type { Point, Stroke } from "../../src/types";
import { installFakeIndexedDb, resetFakeIndexedDb } from "./fakeIndexedDb";

const createdAt = "2026-11-29T00:00:00.000Z";
const pngBase64 = "iVBORw0KGgo=";
const photoBase64 = "/9j/4AAQSkZJRg==";
const photoBlob = new Blob([Buffer.from(photoBase64, "base64")], { type: "image/jpeg" });
const limits = [
  { length: 5_999_999, lastY: 1, keepStrokes: true, result: "線も送る" },
  { length: 6_000_000, lastY: 10, keepStrokes: false, result: "図と写真を送る" },
];

function strokesWithLastY(y: number): Stroke[] {
  // Each leading point adds 14 characters, including its trailing comma.
  const stroke = Array<Point>(428_570).fill({ x: 0, y: 0 });
  stroke.push({ x: 100, y });
  return [stroke];
}

afterEach(() => {
  vi.unstubAllGlobals();
  resetFakeIndexedDb();
});

test.each(limits)(
  "旧ノートブックの線JSONが$length字なら$result",
  async ({ length, lastY, keepStrokes }) => {
    const strokes = strokesWithLastY(lastY);
    expect(JSON.stringify(strokes)).toHaveLength(length);
    const record = observationMetadata({
      id: "legacy-sketch",
      groupId: "goat",
      taskId: "goat",
      createdAt,
      outcome: "self-confirmed",
      strokes,
    });
    record.ownPng = new Blob([Buffer.from(pngBase64, "base64")], {
      type: "image/png",
    });
    record.photoBlob = photoBlob;

    const payload = await buildSharePayload(record, "test-token");
    expect(payload).toMatchObject({ pngBase64, photoBase64 });
    if (keepStrokes) {
      expect(payload?.strokes).toBe(strokes);
    } else {
      expect(JSON.parse(JSON.stringify(payload))).not.toHaveProperty("strokes");
    }
  },
);

test("観察ノートの実写を同じ記録IDに添付し、既存の提出項目を保つ", async () => {
  const record = observationMetadata({
    id: "observed-giraffe",
    groupId: "goat",
    taskId: "goat",
    createdAt,
    outcome: "self-confirmed",
    profileId: "profile-1",
    strokes: [],
  });
  await expect(buildSharePayload(record, "test-token")).resolves.toBeUndefined();
  const payload = await buildSharePayload(
    {
      ...record,
      discovery: "首が長い",
      ownPng: new Blob([Buffer.from(pngBase64, "base64")], { type: "image/png" }),
      photoBlob,
    },
    "test-token",
  );
  expect(payload).toMatchObject({
    id: record.id,
    createdAt,
    animalName: record.animalName,
    taskName: record.taskName,
    groupId: "goat",
    token: "test-token",
    profileId: "profile-1",
    discovery: "首が長い",
    pngBase64,
    photoBase64,
  });
});

test.each(limits)(
  "現行ギャラリーの線JSONが$length字なら$result",
  async ({ length, lastY, keepStrokes }) => {
    const store = new Map<string, string>();
    vi.stubGlobal("localStorage", {
      getItem: (key: string) => store.get(key) ?? null,
      setItem: (key: string, value: string) => void store.set(key, value),
    });
    vi.stubGlobal("indexedDB", installFakeIndexedDb());
    vi.stubGlobal("navigator", { onLine: true });
    const upstream = vi
      .fn<typeof fetch>()
      .mockResolvedValue(new Response(null));
    vi.stubGlobal("fetch", upstream);
    saveShareConfig({
      consent: true,
      endpoint: "https://relay.example/",
      token: "test-token",
    });

    const strokes = strokesWithLastY(lastY);
    expect(JSON.stringify(strokes)).toHaveLength(length);
    const destination = replicaShareDestination();
    expect(destination).toBeDefined();
    await saveReplicaRecord(
      {
        id: "gallery-sketch",
        createdAt,
        sketch: `data:image/png;base64,${pngBase64}`,
        photoBlob,
        groupId: "goat",
        taskId: "goat",
        animalName: "ヤギ",
        strokes,
      },
      destination,
    );

    await expect(flushShareQueue()).resolves.toBe(1);
    expect(upstream).toHaveBeenCalledOnce();
    const payload = JSON.parse(upstream.mock.calls[0][1]!.body as string);
    expect(payload).toMatchObject({ id: "gallery-sketch", pngBase64, photoBase64 });
    if (keepStrokes) {
      expect(JSON.stringify(payload.strokes)).toHaveLength(length);
      expect(payload.strokes[0].at(-1)).toEqual({ x: 100, y: lastY });
    } else {
      expect(payload).not.toHaveProperty("strokes");
    }
  },
);

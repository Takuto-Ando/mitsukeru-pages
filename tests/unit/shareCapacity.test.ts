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
const limits = [
  { length: 5_999_999, lastY: 1, keepStrokes: true, result: "線も送る" },
  { length: 6_000_000, lastY: 10, keepStrokes: false, result: "絵だけ送る" },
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

    const payload = await buildSharePayload(record, "test-token");
    expect(payload.pngBase64).toBe(pngBase64);
    if (keepStrokes) {
      expect(payload.strokes).toBe(strokes);
    } else {
      expect(JSON.parse(JSON.stringify(payload))).not.toHaveProperty("strokes");
    }
  },
);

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
    expect(payload).toMatchObject({ id: "gallery-sketch", pngBase64 });
    if (keepStrokes) {
      expect(JSON.stringify(payload.strokes)).toHaveLength(length);
      expect(payload.strokes[0].at(-1)).toEqual({ x: 100, y: lastY });
    } else {
      expect(payload).not.toHaveProperty("strokes");
    }
  },
);

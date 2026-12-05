import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeAll, expect, test, vi } from "vitest";
import { prepareCloudflareAssets } from "../../scripts/cloudflare-assets";
import { adoptedGroups } from "../../src/content/groups";

function mockKv(values: Map<string, string>) {
  return {
    get: async (key: string | string[]) =>
      typeof key === "string"
        ? (values.get(key) ?? null)
        : new Map(key.map((name) => [name, values.get(name) ?? null])),
    put: async (key: string, value: string) => void values.set(key, value),
    list: async ({ prefix, cursor }: { prefix: string; cursor?: string }) => {
      const names = [...values.keys()].filter((key) => key.startsWith(prefix));
      const offset = Number(cursor ?? 0);
      const end = offset + 2;
      return {
        keys: names.slice(offset, end).map((name) => ({ name })),
        list_complete: end >= names.length,
        cursor: String(end),
      };
    },
  };
}

let worker: {
  fetch: (
    request: Request,
    env: { zooketch_counters?: ReturnType<typeof mockKv> },
  ) => Promise<Response>;
};

beforeAll(async () => {
  const dir = await mkdtemp(join(tmpdir(), "zooketch-counter-worker-"));
  try {
    await prepareCloudflareAssets(dir);
    const code = await readFile(join(dir, "_worker.js"));
    const workerUrl = `data:text/javascript;base64,${code.toString("base64")}`;
    worker = (await import(/* @vite-ignore */ workerUrl)).default;
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});

afterEach(() => vi.useRealTimers());

function bindCounter(values: Map<string, string>) {
  const env = { zooketch_counters: mockKv(values) };
  return (path: string, method = "GET") =>
    worker.fetch(
      new Request(`https://zooketch.pages.dev${path}`, { method }),
      env,
    );
}

const emptyCounts = {
  start: 0,
  photo: 0,
  identified: 0,
  sketch: 0,
  complete: 0,
  submitted: 0,
  survey: 0,
  recog_fail: 0,
  animals: {},
};

test("生成 Worker は全イベントを受け付け、v1 の件数と動物別内訳を集計する", async () => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date("2026-12-04T15:00:00Z"));
  const values = new Map([
    ["2026-12-05:start", "2"],
    ["2026-12-05:complete", "5"],
    ["2026-12-05:unrecognized_event", "99"],
    ["2026-12-05:animal:other", "99"],
    ["2026-12-04:survey", "99"],
  ]);
  const fetchCount = bindCounter(values);
  const hits = [
    "start",
    "photo",
    "identified",
    "sketch",
    "complete",
    "complete&a=giraffe",
    "complete&a=meerkat",
    "complete&a=giraffe",
    "submitted",
    "survey",
    "recog_fail",
  ];
  for (const hit of hits)
    expect((await fetchCount(`/api/hit?e=${hit}`)).status).toBe(204);

  const counts = await fetchCount("/api/counts");
  expect(counts.status).toBe(200);
  expect(counts.headers.get("Cache-Control")).toBe("no-store");
  expect(await counts.json()).toEqual({
    day: "2026-12-05",
    start: 3,
    photo: 1,
    identified: 1,
    sketch: 1,
    complete: 9,
    submitted: 1,
    survey: 1,
    recog_fail: 1,
    animals: { giraffe: 2, meerkat: 1 },
  });
  expect(values.get("2026-12-05:animal:giraffe")).toBe("2");
  expect(values.get("2026-12-05:animal:meerkat")).toBe("1");
});

test("JST の日付が 15:00 UTC に切り替わり、日付指定を検証する", async () => {
  vi.useFakeTimers({ toFake: ["Date"] });
  const values = new Map<string, string>();
  const fetchCount = bindCounter(values);
  vi.setSystemTime(new Date("2026-12-04T14:59:59Z"));
  expect((await fetchCount("/api/hit?e=start")).status).toBe(204);
  vi.setSystemTime(new Date("2026-12-04T15:00:00Z"));
  expect((await fetchCount("/api/hit?e=complete")).status).toBe(204);
  expect(Object.fromEntries(values)).toEqual({
    "2026-12-04:start": "1",
    "2026-12-05:complete": "1",
  });
  const yesterday = await fetchCount("/api/counts?day=2026-12-04");
  expect(await yesterday.json()).toEqual({
    ...emptyCounts,
    day: "2026-12-04",
    start: 1,
  });
  const empty = await fetchCount("/api/counts?day=2024-02-29");
  expect(await empty.json()).toEqual({ ...emptyCounts, day: "2024-02-29" });
  for (const day of ["2026-02-29", "2026-02-30", "2026-2-01", ""])
    expect((await fetchCount(`/api/counts?day=${day}`)).status).toBe(400);
});

test("許可外イベントや採用グループ外の a を拒否し、KV に書き込まない", async () => {
  const values = new Map<string, string>();
  const fetchCount = bindCounter(values);
  for (const query of [
    "",
    "e=other",
    "e=START",
    "e=start&e=other",
    "e=photo&a=giraffe",
    "e=complete&a=",
    "e=complete&a=kyoto-p-ruber",
    "e=complete&a=__proto__",
    "e=complete&a=giraffe-horns",
    "e=complete&a=giraffe&a=other",
  ])
    expect((await fetchCount(`/api/hit?${query}`)).status).toBe(400);
  expect((await fetchCount("/api/hit?e=start", "POST")).status).toBe(405);
  expect(values.size).toBe(0);

  for (const { id } of adoptedGroups)
    expect((await fetchCount(`/api/hit?e=complete&a=${id}`)).status).toBe(204);
  const counts = await (await fetchCount("/api/counts")).json();
  expect(counts.complete).toBe(adoptedGroups.length);
  expect(counts.animals).toEqual(
    Object.fromEntries(adoptedGroups.map(({ id }) => [id, 1])),
  );
});

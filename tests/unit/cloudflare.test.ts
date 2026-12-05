import { test, expect, vi } from "vitest";
import { mkdtemp, mkdir, writeFile, readFile, rm } from "node:fs/promises";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { gunzipSync } from "node:zlib";
import { prepareCloudflareAssets } from "../../scripts/cloudflare-assets";
import { handlePlayCounter } from "../../scripts/cloudflare-counter-worker.mjs";
import { relayShare } from "../../scripts/cloudflare-share-worker.mjs";

test("Cloudflare用の大きなWASMを同じURLで配信し、元バイト列を復元できる", async () => {
  const dir = await mkdtemp(join(tmpdir(), "zooketch-cloudflare-"));
  try {
    await mkdir(join(dir, "assets"));
    const wasm = Buffer.alloc(4096, 7),
      small = Buffer.from("small asset");
    await writeFile(join(dir, "assets/runtime.wasm"), wasm);
    await writeFile(join(dir, "assets/keep.js"), small);
    const result = await prepareCloudflareAssets(dir, 256);
    expect(result).toHaveLength(1);
    expect(
      JSON.parse(await readFile(join(dir, "_routes.json"), "utf8")),
    ).toEqual({
      version: 1,
      include: [
        "/assets/runtime.wasm",
        "/__zooketch-share",
        "/api/hit",
        "/api/counts",
      ],
      exclude: [],
    });
    expect(await readFile(join(dir, "_worker.js"), "utf8")).toContain(
      'encodeBody: "manual"',
    );
    expect(result[0].storedBytes).toBeLessThanOrEqual(256);
    expect(
      gunzipSync(await readFile(join(dir, "assets/runtime.wasm.gz"))),
    ).toEqual(wasm);

    expect(await readFile(join(dir, "assets/keep.js"))).toEqual(small);
    const headers = await readFile(join(dir, "_headers"), "utf8");
    expect(headers).toContain(
      "/assets/runtime.wasm\n  Content-Type: application/wasm\n  Content-Encoding: gzip",
    );
    expect(headers).toContain("/favicon.ico\n  Content-Type: image/x-icon\n");
    expect(headers).toContain("/icons/pitsune-tab.ico\n  Content-Type: image/x-icon\n");
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});

test("プレーカウンターはJSTの日付とイベントごとに件数だけを保存する", async () => {
  const values = new Map<string, string>();
  const kv = {
    get: async (key: string) => values.get(key) ?? null,
    put: async (key: string, value: string) => void values.set(key, value),
  };
  const fetchCount = (path: string, method = "GET") => {
    const url = new URL(path, "https://zooketch.pages.dev");
    return handlePlayCounter(new Request(url, { method }), url, kv);
  };
  vi.useFakeTimers({ toFake: ["Date"] });
  try {
    vi.setSystemTime(new Date("2026-12-04T14:59:59Z"));
    expect((await fetchCount("/api/hit?e=start")).status).toBe(204);
    vi.setSystemTime(new Date("2026-12-04T15:00:00Z"));
    expect((await fetchCount("/api/hit?e=start")).status).toBe(204);
    expect((await fetchCount("/api/hit?e=start")).status).toBe(204);
    expect((await fetchCount("/api/hit?e=complete")).status).toBe(204);
    expect((await fetchCount("/api/hit?e=other")).status).toBe(400);
    expect((await fetchCount("/api/hit?e=start", "POST")).status).toBe(405);
    expect((await fetchCount("/api/counts?day=2026-02-30")).status).toBe(400);

    const today = await fetchCount("/api/counts");
    expect(today.headers.get("Cache-Control")).toBe("no-store");
    expect(await today.json()).toEqual({
      day: "2026-12-05",
      start: 2,
      complete: 1,
    });
    const yesterday = await fetchCount("/api/counts?day=2026-12-04");
    expect(await yesterday.json()).toEqual({
      day: "2026-12-04",
      start: 1,
      complete: 0,
    });
    expect(Object.fromEntries(values)).toEqual({
      "2026-12-04:start": "1",
      "2026-12-05:start": "2",
      "2026-12-05:complete": "1",
    });
  } finally {
    vi.useRealTimers();
  }
});

test("圧縮対象でない大容量ファイルを黙って公開しない", async () => {
  const dir = await mkdtemp(join(tmpdir(), "zooketch-cloudflare-"));
  try {
    await writeFile(join(dir, "large.bin"), Buffer.alloc(4096));
    await expect(prepareCloudflareAssets(dir, 256)).rejects.toThrow(
      /ファイル制限/,
    );
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});

test.each([
  "models/yolox-nano-coco-0.1.1rc0.onnx",
  "models/bioclip-image-int8-0.onnx",
])("%s は同じ URL で圧縮配信される", async (path) => {
  const dir = await mkdtemp(join(tmpdir(), "zooketch-cloudflare-"));
  try {
    const model = Buffer.alloc(4096, 5);
    await mkdir(join(dir, "models"));
    await writeFile(join(dir, path), model);
    const [compressed] = await prepareCloudflareAssets(dir);
    expect(compressed.storedBytes).toBeLessThan(model.length);
    expect(gunzipSync(await readFile(join(dir, path + ".gz")))).toEqual(model);
    const entry = JSON.parse(await readFile(join(dir, "_routes.json"), "utf8"));
    expect(entry.include).toContain("/" + path);
    expect(await readFile(join(dir, "_worker.js"), "utf8")).toContain(
      `"/${path}":{"path":"/${path}.gz","type":"application/octet-stream"}`,
    );
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});

const shareEndpoint = "https://script.google.com/macros/s/test/exec";
const fakeToken = "worker-only";
const workerConfig = {
  ZOOKETCH_SHARE_ENDPOINT: shareEndpoint,
  ZOOKETCH_SHARE_TOKEN: fakeToken,
};
const fakeSketch = {
  id: "test-id",
  createdAt: "2026-11-21T12:00:00.000Z",
  animalName: "キリン",
  taskName: "舌",
  groupId: "giraffe",
  pngBase64: "iVBORAAA",
  photoBase64: "/9j/4AA=",
  strokes: [[{ x: 10, y: 20 }]],
};

function submission(
  body: unknown = fakeSketch,
  origin = "https://zooketch.pages.dev",
) {
  return new Request("https://zooketch.pages.dev/__zooketch-share", {
    method: "POST",
    headers: { Origin: origin, "Content-Type": "text/plain" },
    body: JSON.stringify(body),
  });
}

test("図だけ、または実写だけの提出は受け口に転送しない", async () => {
  const upstream = vi
    .spyOn(globalThis, "fetch")
    .mockResolvedValue(Response.json({ ok: true }));
  try {
    const sketchOnly = { ...fakeSketch, photoBase64: undefined };
    const photoOnly = { ...fakeSketch, pngBase64: undefined, photoBase64: "/9j/4AA=" };
    for (const incomplete of [sketchOnly, photoOnly]) {
      expect((await relayShare(submission(incomplete), workerConfig)).status).toBe(400);
    }
    expect(upstream).not.toHaveBeenCalled();
  } finally {
    upstream.mockRestore();
  }
});

test("旧版の正方形のツノ画像をDriveへ転送せず、切り出し済みは同じIDで送る", async () => {
  const pngHeader = (width: number, height: number) => {
    const header = Buffer.from("iVBORw0KGgoAAAANSUhEUgAABLAAAASw", "base64");
    header.writeUInt32BE(width, 16);
    header.writeUInt32BE(height, 20);
    return header.toString("base64");
  };
  const upstream = vi
    .spyOn(globalThis, "fetch")
    .mockResolvedValue(Response.json({ ok: true }));
  const horns = { ...fakeSketch, taskName: "ツノ" };
  try {
    const old = await relayShare(
      submission({ ...horns, pngBase64: pngHeader(1200, 1200) }),
      workerConfig,
    );
    expect(old.status).toBe(409);
    expect(upstream).not.toHaveBeenCalled();

    const cropped = { ...horns, pngBase64: pngHeader(503, 570) };
    expect((await relayShare(submission(cropped), workerConfig)).status).toBe(204);
    expect(JSON.parse(String(upstream.mock.calls[0][1]!.body))).toMatchObject(cropped);
  } finally {
    upstream.mockRestore();
  }
});

test("Drive中継は許可外の画像や個人情報を除き、Workerだけが認証を添える", async () => {
  const upstream = vi
    .spyOn(globalThis, "fetch")
    .mockResolvedValue(Response.json({ ok: true, duplicated: true }));
  try {
    const response = await relayShare(
      submission(
        {
          ...fakeSketch,
          photo: "private-photo",
          token: "untrusted-client-token",
          profileId: "untrusted-profile",
          strokes: [[{ x: 10, y: 20, photo: "private-photo" }]],
        },
        "https://takuto-ando.github.io",
      ),
      workerConfig,
    );
    expect(response.status).toBe(204);
    expect(response.headers.get("access-control-allow-origin")).toBe(
      "https://takuto-ando.github.io",
    );
    expect(await response.text()).toBe("");
    expect(upstream.mock.calls[0][0]).toBe(shareEndpoint);
    expect(JSON.parse(upstream.mock.calls[0][1]!.body as string)).toEqual({
      ...fakeSketch,
      token: fakeToken,
    });
  } finally {
    upstream.mockRestore();
  }
});

test.each(["/9j/4AAQSkZJRg==", "iVBORw0KGgo="])(
  "Drive中継は写真%sと絵を同じ提出に載せる",
  async (photoBase64) => {
    const upstream = vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValue(Response.json({ ok: true }));
    try {
      const response = await relayShare(
        submission({ ...fakeSketch, photoBase64, token: "client-value" }),
        workerConfig,
      );
      expect(response.status).toBe(204);
      expect(upstream).toHaveBeenCalledOnce();
      expect(JSON.parse(String(upstream.mock.calls[0][1]!.body))).toEqual({
        ...fakeSketch,
        photoBase64,
        token: fakeToken,
      });
    } finally {
      upstream.mockRestore();
    }
  },
);

test("旧版の独立した写真送信を受け口に転送しない", async () => {
  const upstream = vi
    .spyOn(globalThis, "fetch")
    .mockResolvedValue(Response.json({ ok: true }));
  try {
    const response = await relayShare(
      submission({
        ...fakeSketch,
        id: "photo-test-id",
        kind: "photo",
        taskName: "撮影写真",
        token: "untrusted-client-token",
        profileId: "private-profile",
        discovery: "private-note",
      }),
      workerConfig,
    );
    expect(response.status).toBe(410);
    expect(upstream).not.toHaveBeenCalled();
  } finally {
    upstream.mockRestore();
  }
});

test("Drive中継は不正なオリジン・内容を遮断し、受領失敗を200と扱わない", async () => {
  const upstream = vi
    .spyOn(globalThis, "fetch")
    .mockResolvedValue(Response.json({ ok: false }));
  try {
    const wrongOrigin = await relayShare(
      submission(fakeSketch, "https://other.example"),
      workerConfig,
    );
    expect(wrongOrigin.status).toBe(403);
    expect(wrongOrigin.headers.get("access-control-allow-origin")).toBeNull();
    expect((await relayShare(submission(), {})).status).toBe(503);
    expect(
      (
        await relayShare(
          submission({ ...fakeSketch, pngBase64: "bad" }),
          workerConfig,
        )
      ).status,
    ).toBe(400);
    expect(
      (
        await relayShare(
          submission({ ...fakeSketch, animalName: " =1+1" }),
          workerConfig,
        )
      ).status,
    ).toBe(400);
    expect(
      (
        await relayShare(
          submission({ ...fakeSketch, id: "../id" }),
          workerConfig,
        )
      ).status,
    ).toBe(400);
    expect(
      (
        await relayShare(
          submission({ ...fakeSketch, kind: "video" }),
          workerConfig,
        )
      ).status,
    ).toBe(400);
    for (const photoBase64 of [null, "xxxx", "data:image/jpeg;base64,/9j/4AA="]) {
      expect(
        (await relayShare(submission({ ...fakeSketch, photoBase64 }), workerConfig)).status,
      ).toBe(400);
    }
    expect(upstream).not.toHaveBeenCalled();
    expect((await relayShare(submission(), workerConfig)).status).toBe(502);
    expect(upstream).toHaveBeenCalledOnce();
  } finally {
    upstream.mockRestore();
  }
});

test("Drive中継はContent-Lengthが12,000,000 Bを超えると本文を読まずに413を返す", async () => {
  const request = submission();
  request.headers.set("Content-Length", "12000001");
  const upstream = vi
    .spyOn(globalThis, "fetch")
    .mockResolvedValue(Response.json({ ok: true }));
  try {
    const response = await relayShare(request, workerConfig);
    expect(response.status).toBe(413);
    expect(request.bodyUsed).toBe(false);
    expect(upstream).not.toHaveBeenCalled();
  } finally {
    upstream.mockRestore();
  }
});

test.each([
  { bytes: 12_000_000, status: 204 },
  { bytes: 12_000_001, status: 413 },
])(
  "Drive中継はContent-Lengthなしの$bytes Bに$statusを返す",
  async ({ bytes, status }) => {
    const sketch = new TextEncoder().encode(JSON.stringify(fakeSketch));
    // Trailing JSON whitespace fills the byte budget without changing the sketch.
    const padding = new Uint8Array(bytes - sketch.byteLength).fill(0x20);
    const init: RequestInit & { duplex: "half" } = {
      duplex: "half",
      body: new ReadableStream<Uint8Array>({
        start(controller) {
          controller.enqueue(sketch);
          controller.enqueue(padding);
          controller.close();
        },
      }),
    };
    const request = new Request(submission(), init);
    expect(request.headers.has("Content-Length")).toBe(false);

    const upstream = vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValue(Response.json({ ok: true }));
    try {
      const response = await relayShare(request, workerConfig);
      expect(response.status).toBe(status);
      expect(upstream).toHaveBeenCalledTimes(status === 204 ? 1 : 0);
    } finally {
      upstream.mockRestore();
    }
  },
);

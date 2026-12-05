import { readdir, readFile, writeFile, unlink } from "node:fs/promises";
import { join, relative } from "node:path";
import { gzipSync, gunzipSync } from "node:zlib";
import { adoptedAnimals } from "../src/content/adoptedAnimals";
import { playCounterEvents } from "../src/replica/playCounterEvents";

const counterPaths = ["/api/hit", "/api/counts"];

// HTTP compression only: browsers receive exactly the original model/runtime bytes.
// Keep every runtime fallback, model and recognition threshold unchanged.
export async function prepareCloudflareAssets(
  dir: string,
  limit = 25 * 1024 * 1024,
) {
  const headers = [
    "/sw.js\n  Cache-Control: no-cache\n",
    "/\n  Cache-Control: no-cache\n",
    "/replica/\n  Cache-Control: no-cache\n",
    "/figma/\n  Cache-Control: no-cache\n",
    "/plus/\n  Cache-Control: no-cache\n",
    "/dopa/\n  Cache-Control: no-cache\n",
    "/latest/\n  Cache-Control: no-store\n",
    "/favicon.ico\n  Content-Type: image/x-icon\n",
    "/icons/pitsune-tab.ico\n  Content-Type: image/x-icon\n",
  ];
  const aliases: Record<string, { path: string; type: string }> = {};
  const compressed: {
    path: string;
    originalBytes: number;
    storedBytes: number;
  }[] = [];
  let count = 0;
  async function walk(path: string) {
    for (const entry of await readdir(path, { withFileTypes: true })) {
      const file = join(path, entry.name);
      if (entry.isDirectory()) {
        await walk(file);
        continue;
      }
      if (!entry.isFile())
        throw Error("Cloudflare公開データに通常ファイル以外が含まれています");
      count++;
      const bytes = await readFile(file);
      const name = relative(dir, file).split("\\").join("/");
      // Pages automatically compresses application/wasm, but serves .onnx
      // uncompressed. Model URLs are immutable and must identify their bytes.
      const model =
        /^models\/(?:yolox-[\w.-]+|bioclip-image-int8-\d+)\.onnx$/.test(name);
      if (!model && bytes.length <= limit) continue;
      if (!model && !name.endsWith(".wasm"))
        throw Error(`Cloudflareのファイル制限を超えています: ${name}`);
      const type = model ? "application/octet-stream" : "application/wasm";
      const gzip = gzipSync(bytes, { level: 9 });
      if (gzip.length > limit)
        throw Error(`圧縮後もCloudflareのファイル制限を超えています: ${name}`);
      if (!gunzipSync(gzip).equals(bytes))
        throw Error("圧縮の検証に失敗しました");
      // Keep a .gz extension so the asset server does not gzip the stored
      // gzip stream a second time. Preserve the runtime URL with a 200 rewrite.
      await writeFile(file + ".gz", gzip);
      await unlink(file);
      aliases[`/${name}`] = { path: `/${name}.gz`, type };
      for (const url of [name, name + ".gz"])
        headers.push(
          `/${url}\n  Content-Type: ${type}\n  Content-Encoding: gzip\n  Cache-Control: public, max-age=31536000, immutable, no-transform\n`,
        );
      compressed.push({
        path: name,
        originalBytes: bytes.length,
        storedBytes: gzip.length,
      });
    }
  }
  await walk(dir);
  if (count + 10 > 20000)
    throw Error("Cloudflare無料プランのファイル数制限を超えています");
  await writeFile(join(dir, "_headers"), headers.join("\n"));
  await writeFile(
    join(dir, "_routes.json"),
    JSON.stringify({
      version: 1,
      include: [...Object.keys(aliases), "/__zooketch-share", ...counterPaths],
      exclude: [],
    }),
  );
  const shareWorker = await readFile(
    new URL("./cloudflare-share-worker.mjs", import.meta.url),
    "utf8",
  );
  const counterWorker = await readFile(
    new URL("./cloudflare-counter-worker.mjs", import.meta.url),
    "utf8",
  );
  await writeFile(
    join(dir, "_worker.js"),
    `${shareWorker}
const counterEvents = ${JSON.stringify(playCounterEvents)};
const counterAnimalIds = new Set(${JSON.stringify(adoptedAnimals.map(({ id }) => id))});
${counterWorker}
const counterPaths = ${JSON.stringify(counterPaths)};
const aliases = ${JSON.stringify(aliases)};
export default {
  async fetch(request, env) {
    const url = new URL(request.url), assetEntry = aliases[url.pathname];
    if (url.pathname === sharePath) return relayShare(request, env);
    if (counterPaths.includes(url.pathname)) return handlePlayCounter(request, url, env.zooketch_counters);
    if (!assetEntry) return env.ASSETS.fetch(request);
    url.pathname = assetEntry.path;
    const asset = await env.ASSETS.fetch(new Request(url, request));
    if (!asset.ok) return asset;
    const headers = new Headers(asset.headers);
    headers.set("Content-Type", assetEntry.type);
    headers.set("Content-Encoding", "gzip");
    headers.set("Cache-Control", "public, max-age=31536000, immutable, no-transform");
    headers.delete("Content-Length");
    // Stored bytes already contain gzip. Avoid a second automatic encoding.
    return new Response(asset.body, { status: asset.status, headers, encodeBody: "manual" });
  }
};
`,
  );
  return compressed;
}

import { runInNewContext } from "node:vm";
import { expect, test, vi } from "vitest";
import { renderOfflineWorker } from "../../scripts/offline-worker";

const origin = "https://example.test";
const base = "/zooketch/";
const prefix = "zooketch-shell-test-";
const wasm = base + "assets/runtime-AB_cd-12.wasm";
const art = base + "illustrations/animal.svg";
const model = base + "models/detector.onnx";

test("公開版のオフライン起動と更新は同じ版の素材を使い、欠損を回復できる", async () => {
  let online = true;
  let missingArt = false;
  let version = "a";
  const fetchAsset = vi.fn(async (request: Request) => {
    if (!online) throw new TypeError("offline");
    const path = new URL(request.url).pathname;
    if (path === art && missingArt)
      return new Response("<html>fallback</html>", {
        headers: { "Content-Type": "text/html" },
      });
    return new Response(path === art ? version : "runtime");
  });
  const shells = new Map<string, Map<string, Response>>();
  const caches = {
    keys: async () => [...shells.keys()],
    delete: async (name: string) => shells.delete(name),
    async open(name: string) {
      const entries = shells.get(name) ?? new Map<string, Response>();
      shells.set(name, entries);
      const key = (url: string) => new URL(url, origin).pathname;
      return {
        match: async (url: string) => entries.get(key(url))?.clone(),
        put: async (url: string, response: Response) =>
          entries.set(key(url), response.clone()),
        addAll: async (requests: Request[]) => {
          const responses = await Promise.all(requests.map(fetchAsset));
          for (const [index, request] of requests.entries())
            entries.set(key(request.url), responses[index]);
        },
      };
    },
  };

  function loadWorker() {
    const handlers = new Map<string, (event: object) => void>();
    runInNewContext(
      renderOfflineWorker({
        base,
        prefix,
        version,
        urls: [wasm, art],
        optionalUrls: [],
        documents: { "index.html": version, "figma/index.html": version },
      }),
      {
        caches,
        fetch: fetchAsset,
        Request,
        Response,
        URL,
        self: {
          location: { origin },
          addEventListener: (name: string, handler: (event: object) => void) =>
            handlers.set(name, handler),
        },
      },
    );
    return <T>(name: string, fields: object = {}) => {
      let result: Promise<T> | undefined;
      const capture = (promise: Promise<T>) => (result = promise);
      handlers.get(name)!({
        ...fields,
        waitUntil: capture,
        respondWith: capture,
      });
      return result;
    };
  }

  const request = (path: string, mode = "cors") => ({
    url: new URL(path, origin).href,
    method: "GET",
    mode,
  });
  const status = vi.fn();
  const statusRequest = {
    data: "offline-status",
    ports: [{ postMessage: status }],
  };

  const oldWorker = loadWorker();
  await oldWorker("install");
  expect(fetchAsset.mock.calls.map(([input]) => input.cache)).toEqual([
    "default",
    "reload",
  ]);
  fetchAsset.mockClear();
  online = false;
  await oldWorker("message", statusRequest);
  expect(status).toHaveBeenLastCalledWith({ ready: true, version: "a" });
  for (const [path, mode, body] of [
    [base, "navigate", "a"],
    [base + "figma/?study=1", "navigate", "a"],
    [wasm, "cors", "runtime"],
    [art, "cors", "a"],
  ]) {
    const response = await oldWorker<Response>("fetch", {
      request: request(path, mode),
    });
    expect(await response?.text()).toBe(body);
  }
  expect(oldWorker("fetch", { request: request(model) })).toBeUndefined();
  expect(fetchAsset).not.toHaveBeenCalled();

  online = true;
  version = "b";
  missingArt = true;
  const newWorker = loadWorker();
  await expect(newWorker("install")).rejects.toThrow(art);
  expect([...shells.keys()]).toEqual([prefix + "a"]);
  expect(fetchAsset.mock.calls.map(([input]) => input.url)).toEqual([
    origin + art,
  ]);

  missingArt = false;
  await newWorker("install");
  await newWorker("activate");
  expect([...shells.keys()]).toEqual([prefix + "b"]);
  shells.get(prefix + "b")!.delete(art);
  await newWorker("message", statusRequest);
  expect(status).toHaveBeenLastCalledWith({ ready: false, version: "b" });
  missingArt = true;
  const fallback = await newWorker<Response>("fetch", {
    request: request(art),
  });
  expect(fallback?.type).toBe("error");
  expect(shells.get(prefix + "b")!.has(art)).toBe(false);
  missingArt = false;
  const repaired = await newWorker<Response>("fetch", {
    request: request(art),
  });
  expect(await repaired?.text()).toBe("b");
  await newWorker("message", statusRequest);
  expect(status).toHaveBeenLastCalledWith({ ready: true, version: "b" });
});

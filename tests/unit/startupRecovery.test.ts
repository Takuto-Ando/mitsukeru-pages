import { afterEach, expect, test, vi } from "vitest";

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.resetModules();
});

test("起動復旧で停止したアセットの読込を3秒で打ち切って再読み込みする", async () => {
  vi.useFakeTimers();
  const origin = "https://zooketch.pages.dev";
  const asset = new URL("/assets/app.js", origin);
  const reload = vi.fn();
  vi.stubGlobal("window", {
    location: { origin, reload },
    setTimeout,
    clearTimeout,
  });
  vi.stubGlobal("document", {
    querySelectorAll: () => [
      { href: asset.href },
      { href: "https://fonts.example/font.css" },
    ],
  });

  const readBody = vi.fn(
    (signal: AbortSignal) =>
      new Promise<ArrayBuffer>((_resolve, reject) => {
        signal.addEventListener("abort", () => reject(signal.reason), {
          once: true,
        });
      }),
  );
  const fetchAsset = vi.fn(async (_url: URL, { signal }: RequestInit) => ({
    ok: true,
    arrayBuffer: () => readBody(signal!),
  }));
  vi.stubGlobal("fetch", fetchAsset);

  const { retryApplication } = await import("../../src/recovery/startup");
  const retry = retryApplication();
  await vi.advanceTimersByTimeAsync(2_999);
  expect(fetchAsset).toHaveBeenCalledExactlyOnceWith(
    asset,
    expect.objectContaining({ cache: "reload" }),
  );
  expect(readBody).toHaveBeenCalledOnce();
  expect(reload).not.toHaveBeenCalled();

  await vi.advanceTimersByTimeAsync(1);
  expect(readBody.mock.calls[0][0].aborted).toBe(true);
  expect(reload).toHaveBeenCalledOnce();
  await retry;
});

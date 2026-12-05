import { afterEach, expect, test, vi } from "vitest";
import { recordPlayHit } from "../../src/replica/playCounter";

const production = "https://zooketch.pages.dev";

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

test.each([
  [true, "https://preview.zooketch.pages.dev"],
  [false, production],
])(
  "公開ビルドと本番オリジンの両方を満たすときだけ送信する (%s, %s)",
  (prod, origin) => {
    vi.stubEnv("PROD", prod);
    vi.stubGlobal("window", { location: { origin } });
    const fetch = vi.fn();
    vi.stubGlobal("fetch", fetch);
    recordPlayHit("start");
    recordPlayHit("complete");
    expect(fetch).not.toHaveBeenCalled();
  },
);

test("タブ内の開始は1回だけ、完了はCookieとリファラーを付けずに送る", () => {
  vi.stubEnv("PROD", true);
  vi.stubGlobal("window", { location: { origin: production } });
  const session = new Map();
  vi.stubGlobal("sessionStorage", {
    getItem: session.get.bind(session),
    setItem: session.set.bind(session),
  });
  const fetch = vi.fn().mockRejectedValue(new Error("offline"));
  vi.stubGlobal("fetch", fetch);
  recordPlayHit("start");
  recordPlayHit("start");
  recordPlayHit("complete");
  recordPlayHit("complete", "giraffe");
  recordPlayHit("complete", "not-adopted");
  recordPlayHit("photo", "giraffe");
  recordPlayHit("identified");
  recordPlayHit("sketch");
  recordPlayHit("submitted");
  recordPlayHit("survey");
  recordPlayHit("recog_fail");
  const options = {
    keepalive: true,
    credentials: "omit",
    referrerPolicy: "no-referrer",
    cache: "no-store",
  };
  expect(fetch.mock.calls).toEqual([
    ["/api/hit?e=start", options],
    ["/api/hit?e=complete", options],
    ["/api/hit?e=complete&a=giraffe", options],
    ["/api/hit?e=complete", options],
    ["/api/hit?e=photo", options],
    ["/api/hit?e=identified", options],
    ["/api/hit?e=sketch", options],
    ["/api/hit?e=submitted", options],
    ["/api/hit?e=survey", options],
    ["/api/hit?e=recog_fail", options],
  ]);
  expect([...session.values()]).toEqual(["1"]);
});

const startKey = "zooketch-play-counter-start";

export function recordPlayHit(event: "start" | "complete") {
  if (
    !import.meta.env.PROD ||
    window.location.origin !== "https://zooketch.pages.dev"
  )
    return;

  if (event === "start") {
    try {
      if (sessionStorage.getItem(startKey)) return;
      sessionStorage.setItem(startKey, "1");
    } catch {
      // Avoid counting reloads when the browser blocks session storage.
      return;
    }
  }

  void fetch(`/api/hit?e=${event}`, {
    keepalive: true,
    credentials: "omit",
    referrerPolicy: "no-referrer",
    cache: "no-store",
  }).catch(() => {});
}

import { adoptedAnimals } from "../content/adoptedAnimals";
import type { PlayCounterEvent } from "./playCounterEvents";

const startKey = "zooketch-play-counter-start";

export function recordPlayHit(event: PlayCounterEvent, animalId?: string) {
  if (
    !import.meta.env.PROD ||
    typeof window === "undefined" ||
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

  const query = new URLSearchParams({ e: event });
  if (
    event === "complete" &&
    animalId &&
    adoptedAnimals.some(({ id }) => id === animalId)
  )
    query.set("a", animalId);

  void fetch(`/api/hit?${query}`, {
    keepalive: true,
    credentials: "omit",
    referrerPolicy: "no-referrer",
    cache: "no-store",
  }).catch(() => {});
}

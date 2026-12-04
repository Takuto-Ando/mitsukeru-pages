import { useEffect, useState } from "react";
import { areaForAnimal } from "../content/zooAreas";

const start = Date.parse("2026-12-04T00:00:00+09:00");
const end = Date.parse("2026-12-06T00:00:00+09:00");

export function savannaStudyActive(now = Date.now()) {
  return now >= start && now < end;
}

export function inSavanna(groupId: string | undefined) {
  return areaForAnimal(groupId)?.id === "savanna";
}

export function useSavannaStudy(enabled: boolean) {
  const [active, setActive] = useState(savannaStudyActive);
  useEffect(() => {
    if (!enabled) return;
    let timer: number;
    function refresh() {
      window.clearTimeout(timer);
      const now = Date.now();
      setActive(savannaStudyActive(now));
      const deadline = now < start ? start : end;
      if (now < deadline)
        timer = window.setTimeout(refresh, Math.min(deadline - now, 2_147_483_647));
    }
    refresh();
    window.addEventListener("pageshow", refresh);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("pageshow", refresh);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, [enabled]);
  return enabled && active;
}

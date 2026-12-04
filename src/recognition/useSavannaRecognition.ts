import { useEffect, useState } from "react";
import {
  savannaRecognitionActive,
  savannaRecognitionDeadline,
} from "./savannaScope";

export function useSavannaRecognition(enabled: boolean) {
  const [active, setActive] = useState(savannaRecognitionActive);
  useEffect(() => {
    if (!enabled) return;
    let timer: number;
    function refresh() {
      window.clearTimeout(timer);
      const remaining = savannaRecognitionDeadline() - Date.now();
      setActive(remaining > 0);
      if (remaining > 0)
        timer = window.setTimeout(refresh, Math.min(remaining, 2_147_483_647));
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

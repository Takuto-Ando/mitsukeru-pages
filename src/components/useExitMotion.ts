import { useCallback, useEffect, useRef, useState } from "react";

export function useExitMotion(onDone: () => void, duration: number) {
  const [leaving, setLeaving] = useState(false);
  const triggered = useRef(false);
  const timeout = useRef<number>(0);
  const action = useRef(onDone);
  action.current = onDone;
  useEffect(() => () => window.clearTimeout(timeout.current), []);

  const leave = useCallback(() => {
    if (triggered.current) return;
    triggered.current = true;
    if (
      !duration ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      action.current();
      return;
    }
    setLeaving(true);
    timeout.current = window.setTimeout(() => action.current(), duration);
  }, [duration]);

  return { leaving, leave };
}

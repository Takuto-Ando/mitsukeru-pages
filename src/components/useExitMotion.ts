import { useCallback, useEffect, useRef } from "react";

export const sceneExitMs = 235;

export function useSceneAdvance(onAdvance: () => void) {
  const triggered = useRef(false);
  const action = useRef(onAdvance);
  action.current = onAdvance;

  return useCallback(() => {
    if (triggered.current) return;
    triggered.current = true;
    action.current();
  }, []);
}

export function useSceneExit(leaving: boolean, onExit: () => void) {
  const action = useRef(onExit);
  action.current = onExit;
  useEffect(() => {
    if (!leaving) return;
    const timer = window.setTimeout(
      () => action.current(),
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
        ? 0
        : sceneExitMs,
    );
    return () => window.clearTimeout(timer);
  }, [leaving]);
}

import { useEffect, useState } from "react";
import { Sparkles, Zap } from "lucide-react";
import { Pitsune } from "../components/Pitsune";
import { playConfetti } from "../components/confetti";

let stopConfetti: (() => void) | undefined;

export function fireConfetti(count: number) {
  const shell = document.querySelector<HTMLElement>(".dopa-on");
  if (!shell) return;
  stopConfetti?.();
  stopConfetti = playConfetti(shell, {
    count,
    className: "dopa-confetti-canvas",
    onStop: () => {
      stopConfetti = undefined;
    },
  });
}

export type DopaCelebration = {
  kind: "jackpot" | "levelup";
  title: string;
  sub: string;
  xp: number;
};

export function celebrateDopa(celebration: DopaCelebration) {
  fireConfetti(celebration.kind === "jackpot" ? 156 : 112);
  window.dispatchEvent(
    new CustomEvent<DopaCelebration>("dopa:celebrate", { detail: celebration }),
  );
}

export function DopaOverlay() {
  const [event, setEvent] = useState<{ id: number; reward: DopaCelebration }>();
  useEffect(() => {
    let id = 0;
    let timer: number | undefined;
    const celebrate = (event: Event) => {
      setEvent({
        id: ++id,
        reward: (event as CustomEvent<DopaCelebration>).detail,
      });
      window.clearTimeout(timer);
      timer = window.setTimeout(() => setEvent(undefined), 2500);
    };
    window.addEventListener("dopa:celebrate", celebrate);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("dopa:celebrate", celebrate);
      stopConfetti?.();
    };
  }, []);
  if (!event) return null;
  const { kind, title, sub, xp } = event.reward;
  return (
    <div key={event.id} className="dopa-overlay" data-kind={kind} role="status">
      <div className="dopa-overlay-rays" aria-hidden="true" />
      <div className="dopa-overlay-card">
        <div className="dopa-overlay-lamps" aria-hidden="true" />
        <div className="dopa-overlay-stage">
          <Sparkles
            className="dopa-overlay-star"
            size={43}
            aria-hidden="true"
          />
          <Pitsune pose="cheer" className="dopa-overlay-pitsune" />
          <Zap
            className="dopa-overlay-star dopa-overlay-star-right"
            size={46}
            aria-hidden="true"
          />
        </div>
        <p className="dopa-overlay-title">{title}</p>
        <p className="dopa-overlay-sub">{sub}</p>
        <strong className="dopa-overlay-xp">+{xp} XP</strong>
      </div>
    </div>
  );
}

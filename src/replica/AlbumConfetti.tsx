import { useEffect, useRef } from "react";
import "./album-confetti.css";

const palette = [
  ["#f9a846", "#ce782b"],
  ["#86a843", "#608234"],
  ["#ed928a", "#c96363"],
  ["#f3c344", "#d69a29"],
  ["#6cbca8", "#519b8b"],
  ["#aa96ca", "#846fb6"],
] as const;

function makeParticles(pieceScale: number) {
  let seed = 0x12a4f87d;
  const random = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 0x100000000;
  };
  const range = (min: number, max: number) => min + (max - min) * random();

  return Array.from({ length: 168 }, (_, index) => ({
    direction: index % 2 === 0 ? 1 : -1,
    origin: range(0.62, 0.77),
    speed: range(0.38, 1.2),
    lift: range(0.45, 0.88),
    gravity: range(0.8, 1.23),
    delay: index < 124 ? range(0, 0.17) : range(0.22, 0.46),
    lifetime: range(1.45, 2.1),
    width: range(2.2, 5.5) * pieceScale,
    length: range(3, 8) * pieceScale,
    angle: range(0, Math.PI * 2),
    spin: range(-8, 8),
    flip: range(5, 14),
    shape: Math.floor(random() * 4),
    colors: palette[Math.floor(random() * palette.length)],
  }));
}

export function AlbumConfetti({ pieceScale = 1 }: { pieceScale?: number }) {
  const layer = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = layer.current;
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (!canvas || reducedMotion.matches) return;

    const context = canvas.getContext("2d");
    if (!context) return;
    const width = canvas.clientWidth;
    const height = canvas.clientHeight;
    const ratio = Math.min(window.devicePixelRatio || 1, 1.5);
    canvas.width = Math.ceil(width * ratio);
    canvas.height = Math.ceil(height * ratio);
    context.scale(ratio, ratio);

    const particles = makeParticles(pieceScale);
    const startedAt = performance.now();
    let frame: number;

    const stop = () => {
      cancelAnimationFrame(frame);
      canvas.width = 1;
      canvas.height = 1;
    };

    function onMotionChange() {
      if (reducedMotion.matches) stop();
    }

    const paint = (now: number) => {
      const elapsed = (now - startedAt) / 1000;
      if (elapsed >= 2.6) {
        stop();
        return;
      }
      context.clearRect(0, 0, width, height);
      for (const piece of particles) {
        const age = elapsed - piece.delay;
        if (age < 0 || age >= piece.lifetime) continue;
        const startX = piece.direction === 1 ? -6 : width + 6;
        const travel = width * piece.speed * age * (1 - 0.19 * age);
        const sway = Math.sin(piece.angle + age * 6) * age * 7;
        const x = startX + piece.direction * travel + sway;
        const y = height * (piece.origin - piece.lift * age + piece.gravity * age ** 2 / 2);
        if (x < -10 || x > width + 10 || y > height + 10) continue;

        const face = Math.cos(piece.angle + age * piece.flip);
        const paperWidth = Math.max(0.7, piece.width * Math.abs(face));
        context.save();
        context.translate(x, y);
        context.rotate(piece.angle + age * piece.spin);
        context.globalAlpha = Math.min(1, (piece.lifetime - age) * 4);
        context.fillStyle = piece.colors[face < 0 ? 1 : 0];
        if (piece.shape === 0) {
          context.beginPath();
          context.ellipse(0, 0, paperWidth / 2, piece.width / 2, 0, 0, Math.PI * 2);
          context.fill();
        } else if (piece.shape === 1) {
          context.beginPath();
          context.moveTo(-paperWidth / 2, -piece.length / 2);
          context.lineTo(paperWidth / 2, -piece.length / 3);
          context.lineTo(paperWidth / 4, piece.length / 2);
          context.lineTo(-paperWidth / 2, piece.length / 4);
          context.closePath();
          context.fill();
        } else {
          context.fillRect(-paperWidth / 2, -piece.length / 2, paperWidth, piece.length);
        }
        context.restore();
      }
      frame = requestAnimationFrame(paint);
    };

    frame = requestAnimationFrame(paint);
    reducedMotion.addEventListener("change", onMotionChange);
    return () => {
      stop();
      reducedMotion.removeEventListener("change", onMotionChange);
    };
  }, [pieceScale]);

  return <canvas className="album-confetti" ref={layer} aria-hidden="true" />;
}

const colors = [
  "#ff579f",
  "#8dfdff",
  "#feed49",
  "#af84ff",
  "#5affa4",
  "#ff9635",
];

export function playConfetti(
  target: HTMLElement,
  {
    count,
    className,
    duration = 2.05,
    onStop,
  }: {
    count: number;
    className: string;
    duration?: number;
    onStop?: () => void;
  },
) {
  if (
    document.hidden ||
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
  )
    return;

  const canvas = document.createElement("canvas");
  canvas.className = className;
  canvas.setAttribute("aria-hidden", "true");
  const context = canvas.getContext("2d");
  if (!context) return;
  const ratio = Math.min(window.devicePixelRatio || 1, 1.5);
  const width = window.innerWidth;
  const height = window.innerHeight;
  canvas.width = Math.round(width * ratio);
  canvas.height = Math.round(height * ratio);
  context.scale(ratio, ratio);
  target.append(canvas);

  const pieces = Array.from({ length: Math.min(160, count) }, (_, i) => ({
    direction: i % 2 ? 1 : -1,
    size: 4 + Math.random() * 8,
    vx: width * (0.22 + Math.random() * 0.51),
    vy: height * (0.46 + Math.random() * 0.73),
    spin: (Math.random() - 0.5) * 13,
    shade: colors[i % colors.length],
    delay: Math.random() * 0.32,
  }));
  const start = performance.now();
  const gravity = height * 0.87;
  let frame = requestAnimationFrame(paint);
  function stop() {
    cancelAnimationFrame(frame);
    document.removeEventListener("visibilitychange", onVisibility);
    canvas.remove();
    onStop?.();
  }
  function onVisibility() {
    if (document.hidden) stop();
  }
  document.addEventListener("visibilitychange", onVisibility);
  function paint(now: number) {
    if (!context) return;
    const elapsed = (now - start) / 1000;
    if (elapsed >= duration || !canvas.isConnected) {
      stop();
      return;
    }
    context.clearRect(0, 0, width, height);
    context.globalAlpha = Math.min(1, (duration - elapsed) * 2.5);
    for (const piece of pieces) {
      const time = elapsed - piece.delay;
      if (time < 0) continue;
      const x =
        (piece.direction > 0 ? width * 0.06 : width * 0.94) +
        piece.direction * piece.vx * time * (1 - time * 0.2);
      const y = height * 0.77 - piece.vy * time + gravity * time * time * 0.5;
      context.save();
      context.translate(x, y);
      context.rotate(piece.spin * time);
      context.fillStyle = piece.shade;
      context.fillRect(
        -piece.size / 2,
        -piece.size,
        piece.size,
        piece.size * 1.7,
      );
      context.restore();
    }
    frame = requestAnimationFrame(paint);
  }
  return stop;
}

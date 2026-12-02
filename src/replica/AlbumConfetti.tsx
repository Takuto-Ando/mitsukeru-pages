import type { CSSProperties } from "react";
import "./album-confetti.css";

export function AlbumConfetti() {
  return (
    <div className="album-confetti" aria-hidden="true">
      {Array.from({ length: 32 }, (_, index) => (
        <i
          key={index}
          style={
            {
              "--confetti-position": `${(index * 37) % 100}%`,
              "--confetti-drift": `${(index * 13) % 180 - 90}px`,
              "--confetti-delay": `${(index * 31) % 445}ms`,
            } as CSSProperties
          }
        />
      ))}
    </div>
  );
}

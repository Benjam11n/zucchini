import type { CSSProperties } from "react";

import { MASCOTS } from "@/renderer/assets/mascots";

const CONFETTI_COLORS = [
  "var(--ring-fitness)",
  "var(--secondary)",
  "var(--ring-productivity)",
  "var(--ring-nutrition)",
];

/** Spread left to right, with heights and angles that look random. */
const CONFETTI_PIECES = Array.from({ length: 28 }, (_, index) => {
  const startAngle = ((index * 53) % 70) - 35;

  return {
    id: `confetti-${index}`,
    style: {
      "--confetti-from": `${startAngle}deg`,
      "--confetti-to": `${startAngle + (index % 2 === 0 ? 96 : -96)}deg`,
      "--confetti-x": `${-260 + index * 19}px`,
      "--confetti-y": `${-250 - ((index * 97) % 250)}px`,
      animationDelay: `${index * 12}ms`,
      backgroundColor: CONFETTI_COLORS[index % CONFETTI_COLORS.length],
    } as CSSProperties,
  };
});

export function TodayCelebrationOverlay({ isOpen }: { isOpen: boolean }) {
  if (!isOpen) {
    return null;
  }

  return (
    <div className="celebration pointer-events-none fixed inset-0 z-50 grid place-items-center overflow-hidden">
      {CONFETTI_PIECES.map(({ id, style }) => (
        <span
          className="celebration-confetti col-start-1 row-start-1 h-3 w-1.5 rounded-full motion-reduce:hidden"
          key={id}
          style={style}
        />
      ))}
      <img
        alt="Celebrating Zucchini mascot"
        className="celebration-mascot col-start-1 row-start-1 size-28 object-contain motion-reduce:animate-none sm:size-32"
        src={MASCOTS.celebrate}
      />
    </div>
  );
}

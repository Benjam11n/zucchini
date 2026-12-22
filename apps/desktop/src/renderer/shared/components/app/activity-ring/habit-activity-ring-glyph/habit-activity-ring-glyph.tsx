import { useHabitCategoryPreferences } from "@/renderer/shared/providers/habit-category-preferences";
import type { HabitCategoryProgress } from "@/shared/domain/habit";
import type { HabitCategoryPreferences } from "@/shared/domain/settings";

/** From the outer ring to the inner one. */
export const ACTIVITY_RING_ORDER = [
  "fitness",
  "nutrition",
  "productivity",
] as const;

interface HabitActivityRingGlyphProps {
  categoryPreferences?: HabitCategoryPreferences;
  categoryProgress: HabitCategoryProgress[];
  size: number;
}

export function HabitActivityRingGlyph({
  categoryPreferences,
  categoryProgress,
  size,
}: HabitActivityRingGlyphProps) {
  const savedPreferences = useHabitCategoryPreferences();
  const preferences = categoryPreferences ?? savedPreferences;
  const center = size / 2;
  const strokeWidth = Math.max(3, Math.round(size * 0.12));
  const ringGap = Math.max(1, Math.round(size * 0.035));

  return (
    <svg
      aria-hidden="true"
      className="shrink-0 -rotate-90"
      fill="none"
      height={size}
      strokeWidth={strokeWidth}
      viewBox={`0 0 ${size} ${size}`}
      width={size}
    >
      {ACTIVITY_RING_ORDER.map((category, index) => {
        const radius =
          (size - strokeWidth) / 2 - index * (strokeWidth + ringGap);
        const progress =
          categoryProgress.find((entry) => entry.category === category)
            ?.progress ?? 0;

        return (
          <g key={category}>
            <circle
              className="stroke-zinc-200/60 dark:stroke-zinc-800/70"
              cx={center}
              cy={center}
              r={radius}
            />
            <circle
              cx={center}
              cy={center}
              pathLength={100}
              r={radius}
              stroke={preferences[category].color}
              strokeDasharray={100}
              strokeDashoffset={100 - progress}
              strokeLinecap="round"
            />
          </g>
        );
      })}
    </svg>
  );
}

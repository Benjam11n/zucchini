import { useHabitCategoryPreferences } from "@/renderer/shared/providers/habit-category-preferences";
import type { HabitCategory } from "@/shared/domain/habit";

/** A dot in the color of the category. */
export function HabitCategoryMarker({ category }: { category: HabitCategory }) {
  const { color, label } = useHabitCategoryPreferences()[category];

  return (
    <span
      aria-label={`${label} category`}
      className="size-2.5 shrink-0 rounded-full"
      role="img"
      style={{ backgroundColor: color }}
    />
  );
}

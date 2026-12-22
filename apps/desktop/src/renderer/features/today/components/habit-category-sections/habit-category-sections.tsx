import { Flame } from "lucide-react";
import type { ReactNode } from "react";

import { getHabitCategoryPresentation } from "@/renderer/shared/components/app/habit-category/lib/presentation";
import { useHabitCategoryPreferences } from "@/renderer/shared/providers/habit-category-preferences";
import type { CategoryStreak } from "@/shared/domain/category-streak";
import { HABIT_CATEGORY_SLOTS } from "@/shared/domain/habit";
import type { HabitCategory, HabitWithStatus } from "@/shared/domain/habit";

interface HabitCategorySectionsProps<T extends HabitWithStatus> {
  categoryStreaks?: Partial<Record<HabitCategory, CategoryStreak>> | undefined;
  habits: T[];
  renderHabit: (habit: T) => ReactNode;
}

export function HabitCategorySections<T extends HabitWithStatus>({
  categoryStreaks,
  habits,
  renderHabit,
}: HabitCategorySectionsProps<T>) {
  const categoryPreferences = useHabitCategoryPreferences();
  const habitsByCategory = Map.groupBy(habits, ({ category }) => category);

  return HABIT_CATEGORY_SLOTS.map(({ value }) => {
    const categoryHabits = habitsByCategory.get(value);
    if (!categoryHabits) {
      return null;
    }

    const {
      accentTextColor,
      color,
      icon: Icon,
      label,
    } = getHabitCategoryPresentation(value, categoryPreferences);
    const streakDays = categoryStreaks?.[value]?.currentStreak ?? 0;

    return (
      <div className="grid gap-1" key={value}>
        <div
          className="flex items-center gap-2 px-0.5 pb-1 text-[0.68rem]"
          style={{ color: accentTextColor }}
        >
          <Icon className="size-3 shrink-0 opacity-60" />
          <span className="tracking-wide uppercase">{label}</span>
          {streakDays > 0 ? (
            <span
              className="inline-flex h-4 items-center gap-1 rounded-sm px-1 tabular-nums"
              style={{ backgroundColor: `${color}18` }}
              title={`${label} streak`}
            >
              <Flame className="size-2.5" />
              {streakDays}d
            </span>
          ) : null}
          <span className="ml-auto text-muted-foreground/60 tabular-nums">
            {categoryHabits.filter(({ completed }) => completed).length}/
            {categoryHabits.length}
          </span>
        </div>
        <div className="grid gap-px">{categoryHabits.map(renderHabit)}</div>
      </div>
    );
  });
}

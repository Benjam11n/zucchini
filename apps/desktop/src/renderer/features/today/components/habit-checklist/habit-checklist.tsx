import { ListChecks, Pause, Play } from "lucide-react";
import type { ReactNode } from "react";

import { HabitCategorySections } from "@/renderer/features/today/components/habit-category-sections/habit-category-sections";
import { getHabitRowId } from "@/renderer/features/today/lib/today-keyboard-row-ids";
import { Button } from "@/renderer/shared/components/ui/button";
import {
  HabitListCard,
  HabitListEmptyState,
} from "@/renderer/shared/components/ui/habit-list";
import { HabitListItem } from "@/renderer/shared/components/ui/habit-list-item";
import type { KeyboardRowProps } from "@/renderer/shared/components/ui/habit-list-item";
import type { CategoryStreak } from "@/shared/domain/category-streak";
import type {
  Habit,
  HabitCategory,
  HabitWithStatus,
} from "@/shared/domain/habit";
import type { HabitStreak } from "@/shared/domain/habit-streak";

interface HabitChecklistProps {
  categoryStreaks?: Partial<Record<HabitCategory, CategoryStreak>>;
  disabled?: boolean;
  emptyAction?: ReactNode;
  emptyMessage: string;
  getRowProps?: (rowId: string) => KeyboardRowProps | undefined;
  habitStreaks?: Record<number, HabitStreak>;
  habits: HabitWithStatus[];
  headerActions?: ReactNode;
  onResume?: (habitId: number) => void;
  /** Without it, the list is read-only. */
  onToggle?: (habitId: number) => void;
  pausedHabits?: Habit[];
  title: string;
}

export function HabitChecklist({
  categoryStreaks,
  disabled = false,
  emptyAction,
  emptyMessage,
  getRowProps,
  habitStreaks,
  habits,
  headerActions,
  onResume,
  onToggle,
  pausedHabits = [],
  title,
}: HabitChecklistProps) {
  return (
    <HabitListCard
      completedCount={habits.filter(({ completed }) => completed).length}
      headerActions={headerActions}
      icon={ListChecks}
      title={title}
      totalCount={habits.length}
    >
      {habits.length + pausedHabits.length === 0 ? (
        <HabitListEmptyState action={emptyAction}>
          {emptyMessage}
        </HabitListEmptyState>
      ) : null}

      <HabitCategorySections
        categoryStreaks={categoryStreaks}
        habits={habits}
        renderHabit={(habit) => (
          <HabitListItem
            disabled={disabled}
            habit={habit}
            key={habit.id}
            keyboardRowProps={getRowProps?.(getHabitRowId(habit))}
            onToggle={() => onToggle?.(habit.id)}
            readOnly={!onToggle}
            streak={habitStreaks?.[habit.id]}
          />
        )}
      />

      {pausedHabits.length > 0 ? (
        <div className="grid gap-1">
          <div className="flex items-center gap-2 px-0.5 pb-1 text-[0.68rem] text-muted-foreground">
            <Pause className="size-3 shrink-0" />
            <span className="tracking-wide uppercase">Paused</span>
            <span className="hidden opacity-70 sm:inline">
              Do not count as missed
            </span>
            <span className="ml-auto tabular-nums opacity-70">
              {pausedHabits.length}
            </span>
          </div>
          {pausedHabits.map((habit) => (
            <div
              className="flex items-center gap-3 rounded-lg bg-muted/25 px-3 py-2.5 text-sm text-muted-foreground"
              key={habit.id}
            >
              <span className="min-w-0 flex-1 break-words">{habit.name}</span>
              <Button
                aria-label={`Resume ${habit.name}`}
                onClick={() => onResume?.(habit.id)}
                size="sm"
                type="button"
                variant="outline"
              >
                <Play className="size-3.5" />
                Resume
              </Button>
            </div>
          ))}
        </div>
      ) : null}
    </HabitListCard>
  );
}

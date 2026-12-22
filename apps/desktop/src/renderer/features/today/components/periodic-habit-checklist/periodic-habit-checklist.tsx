import { CalendarRange } from "lucide-react";

import { FocusQuotaRow } from "@/renderer/features/today/components/focus-quota-row/focus-quota-row";
import { PeriodicHabitListItem } from "@/renderer/features/today/components/periodic-habit-list-item/periodic-habit-list-item";
import { getHabitRowId } from "@/renderer/features/today/lib/today-keyboard-row-ids";
import { HabitListCard } from "@/renderer/shared/components/ui/habit-list";
import type { KeyboardRowProps } from "@/renderer/shared/components/ui/habit-list-item";
import { formatDateKey } from "@/shared/domain/date-format";
import type { FocusQuotaGoalWithStatus } from "@/shared/domain/goal";
import type { HabitWithStatus } from "@/shared/domain/habit";
import { getHabitPeriod } from "@/shared/domain/habit-period";

const PERIODS = [
  { frequency: "weekly", title: "This Week" },
  { frequency: "monthly", title: "This Month" },
] as const;

interface PeriodicHabitChecklistProps {
  dateKey: string;
  focusQuotaGoals: FocusQuotaGoalWithStatus[];
  getRowProps?: (rowId: string) => KeyboardRowProps | undefined;
  habits: HabitWithStatus[];
  /** Without it, the list is read-only. */
  onChangeProgress?: (habitId: number, change: -1 | 1) => void;
}

export function PeriodicHabitChecklist({
  dateKey,
  focusQuotaGoals,
  getRowProps,
  habits,
  onChangeProgress,
}: PeriodicHabitChecklistProps) {
  const goalRatios = [
    ...habits.map((habit) => habit.completedCount / habit.targetCount),
    ...focusQuotaGoals.map(
      (goal) => goal.completedMinutes / goal.targetMinutes
    ),
  ].map((ratio) => Math.min(ratio, 1));

  if (goalRatios.length === 0) {
    return null;
  }

  return (
    <HabitListCard
      completedCount={
        [...habits, ...focusQuotaGoals].filter(({ completed }) => completed)
          .length
      }
      icon={CalendarRange}
      progress={
        goalRatios.reduce((total, ratio) => total + ratio, 0) /
        goalRatios.length
      }
      title="Beyond Today"
      totalCount={goalRatios.length}
    >
      {PERIODS.map(({ frequency, title }) => {
        const periodHabits = habits.filter(
          (habit) => habit.frequency === frequency
        );
        const periodGoals = focusQuotaGoals.filter(
          (goal) => goal.frequency === frequency
        );
        if (periodHabits.length + periodGoals.length === 0) {
          return null;
        }

        return (
          <div className="grid gap-2.5" key={frequency}>
            <div className="flex items-center justify-between gap-3">
              <h3 className="text-sm font-medium">{title}</h3>
              <span className="text-xs text-muted-foreground">
                Resets{" "}
                {formatDateKey(
                  getHabitPeriod(frequency, dateKey).end,
                  "shortDateWithDayShort"
                )}
              </span>
            </div>
            <div className="grid gap-1">
              {periodGoals.map((goal) => (
                <FocusQuotaRow goal={goal} key={goal.id} />
              ))}
              {periodHabits.map((habit) => (
                <PeriodicHabitListItem
                  habit={habit}
                  key={habit.id}
                  keyboardRowProps={getRowProps?.(getHabitRowId(habit))}
                  onChangeProgress={onChangeProgress}
                />
              ))}
            </div>
          </div>
        );
      })}
    </HabitListCard>
  );
}

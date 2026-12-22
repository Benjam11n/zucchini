import { ACTIVITY_RING_ORDER } from "@/renderer/shared/components/app/activity-ring/habit-activity-ring-glyph/habit-activity-ring-glyph";
import type { Habit } from "@/shared/domain/habit";

export type DropPosition = "after" | "before";

export function moveHabit(
  habits: Habit[],
  habitId: number,
  targetHabitId: number,
  position: DropPosition
): Habit[] {
  const movedHabit = habits.find(({ id }) => id === habitId);
  if (!movedHabit || habitId === targetHabitId) {
    return habits;
  }

  const otherHabits = habits.filter((habit) => habit !== movedHabit);
  const targetIndex = otherHabits.findIndex(({ id }) => id === targetHabitId);
  return otherHabits.toSpliced(
    position === "before" ? targetIndex : targetIndex + 1,
    0,
    movedHabit
  );
}

export function sortHabitsByCategory(habits: Habit[]): Habit[] {
  return habits.toSorted(
    (left, right) =>
      ACTIVITY_RING_ORDER.indexOf(left.category) -
      ACTIVITY_RING_ORDER.indexOf(right.category)
  );
}

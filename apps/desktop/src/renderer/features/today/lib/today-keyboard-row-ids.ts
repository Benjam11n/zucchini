import type { Habit } from "@/shared/domain/habit";
import type { HabitCarryover } from "@/shared/domain/habit-carryover";

export function getHabitRowId({ id }: Pick<Habit, "id">): string {
  return `habit-row-${id}`;
}

export function getCarryoverRowId({
  id,
  sourceDate,
}: Pick<HabitCarryover, "id" | "sourceDate">): string {
  return `carryover-${sourceDate}-${id}`;
}

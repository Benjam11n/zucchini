import type {
  HabitCategory,
  HabitFrequency,
  HabitWithStatus,
  HabitWeekday,
} from "@/shared/domain/habit";

export interface HabitPeriodStatusSnapshot {
  category: HabitCategory;
  completed: boolean;
  completedAt: string | null;
  completedCount: number;
  createdAt: string;
  frequency: HabitFrequency;
  habitId: number;
  name: string;
  periodEnd: string;
  periodStart: string;
  selectedWeekdays: HabitWeekday[] | null;
  sortOrder: number;
  targetCount: number;
}

export function toHabitWithStatus({
  completedAt: _completedAt,
  habitId,
  periodEnd: _periodEnd,
  periodStart: _periodStart,
  ...habit
}: HabitPeriodStatusSnapshot): HabitWithStatus {
  return { ...habit, id: habitId, isArchived: false, pausedAt: null };
}

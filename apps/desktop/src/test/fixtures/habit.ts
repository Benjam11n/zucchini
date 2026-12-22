import type { HabitWithStatus } from "@/shared/domain/habit";

export function createTestHabit(
  overrides: Partial<HabitWithStatus> = {}
): HabitWithStatus {
  const id = overrides.id ?? 1;

  return {
    category: "productivity",
    completed: false,
    completedCount: 0,
    createdAt: "2026-03-01T00:00:00.000Z",
    frequency: "daily",
    id,
    isArchived: false,
    name: `Habit ${id}`,
    pausedAt: null,
    selectedWeekdays: null,
    sortOrder: id - 1,
    targetCount: 1,
    ...overrides,
  };
}

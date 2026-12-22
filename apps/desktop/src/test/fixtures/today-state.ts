import { createDefaultAppSettings } from "@/shared/domain/settings";
import type { TodayState } from "@/shared/read-models/today-state";

export function createEmptyTodayDetails(
  date: string
): Pick<
  TodayState,
  | "categoryStreaks"
  | "focusQuotaGoals"
  | "habitCarryovers"
  | "habitStreaks"
  | "windDown"
> {
  return {
    categoryStreaks: {
      fitness: { bestStreak: 0, category: "fitness", currentStreak: 0 },
      nutrition: { bestStreak: 0, category: "nutrition", currentStreak: 0 },
      productivity: {
        bestStreak: 0,
        category: "productivity",
        currentStreak: 0,
      },
    },
    focusQuotaGoals: [],
    habitCarryovers: [],
    habitStreaks: {},
    windDown: {
      actions: [],
      completedCount: 0,
      date,
      isComplete: false,
      totalCount: 0,
    },
  };
}

export function createTestTodayState(
  overrides: Partial<TodayState> = {}
): TodayState {
  const date = overrides.date ?? "2026-03-10";

  return {
    ...createEmptyTodayDetails(date),
    date,
    dayStatus: null,
    focusMinutes: 0,
    habits: [],
    settings: createDefaultAppSettings(),
    streak: {
      availableFreezes: 1,
      bestStreak: 3,
      currentStreak: 2,
      lastEvaluatedDate: "2026-03-09",
    },
    ...overrides,
  };
}

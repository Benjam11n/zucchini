import type {
  dailySummary,
  dayStatus,
  focusSessions,
  habitPeriodStatus,
  habits,
} from "@/main/infra/db/schema";
import type { DayStatus, DayStatusKind } from "@/shared/domain/day-status";
import type { FocusSession } from "@/shared/domain/focus-session";
import {
  normalizeHabitCategory,
  normalizeHabitFrequency,
  normalizeHabitTargetCount,
  normalizeHabitWeekdays,
} from "@/shared/domain/habit";
import type { Habit } from "@/shared/domain/habit";
import type { HabitPeriodStatusSnapshot } from "@/shared/domain/habit-period-status-snapshot";
import type { DailySummary } from "@/shared/domain/streak";

function parseDayStatusKind(value: string): DayStatusKind {
  if (value === "rescheduled" || value === "rest" || value === "sick") {
    return value;
  }

  throw new Error(`Invalid day status kind "${value}".`);
}

function parseHabitWeekdays(value: string | null) {
  return normalizeHabitWeekdays(value ? JSON.parse(value) : null);
}

export function mapHabit(
  row: typeof habits.$inferSelect & { pausedAt: string | null }
): Habit {
  const frequency = normalizeHabitFrequency(row.frequency);

  return {
    ...row,
    category: normalizeHabitCategory(row.category),
    frequency,
    selectedWeekdays: parseHabitWeekdays(row.selectedWeekdays),
    targetCount: normalizeHabitTargetCount(frequency, row.targetCount),
  };
}

export function mapDailySummary(
  row: typeof dailySummary.$inferSelect
): DailySummary {
  return {
    ...row,
    dayStatus:
      row.dayStatus === null ? null : parseDayStatusKind(row.dayStatus),
  };
}

export function mapDayStatus(row: typeof dayStatus.$inferSelect): DayStatus {
  return { ...row, kind: parseDayStatusKind(row.kind) };
}

export function mapFocusSession(
  row: typeof focusSessions.$inferSelect
): FocusSession {
  return {
    ...row,
    entryKind: row.entryKind === "partial" ? "partial" : "completed",
  };
}

export function mapHabitPeriodStatusSnapshot(
  row: typeof habitPeriodStatus.$inferSelect
): HabitPeriodStatusSnapshot {
  const frequency = normalizeHabitFrequency(row.frequency);

  return {
    category: normalizeHabitCategory(row.habitCategory),
    completed: row.completed,
    completedAt: row.completedAt,
    completedCount: row.completedCount,
    createdAt: row.habitCreatedAt,
    frequency,
    habitId: row.habitId,
    name: row.habitName,
    periodEnd: row.periodEnd,
    periodStart: row.periodStart,
    selectedWeekdays: parseHabitWeekdays(row.habitSelectedWeekdays),
    sortOrder: row.habitSortOrder,
    targetCount: normalizeHabitTargetCount(frequency, row.habitTargetCount),
  };
}

import type { SqliteAppRepository } from "@/main/infra/persistence/sqlite-app-repository";
import type { CategoryStreak } from "@/shared/domain/category-streak";
import type { Clock } from "@/shared/domain/clock";
import { addDays } from "@/shared/domain/date-key";
import type { DayStatusKind } from "@/shared/domain/day-status";
import { toFocusMinutes } from "@/shared/domain/focus-session";
import { HABIT_CATEGORY_SLOTS, isDailyHabit } from "@/shared/domain/habit";
import type { HabitCategory, HabitWithStatus } from "@/shared/domain/habit";
import type { HabitCarryover } from "@/shared/domain/habit-carryover";
import { toHabitWithStatus } from "@/shared/domain/habit-period-status-snapshot";
import type { HabitPeriodStatusSnapshot } from "@/shared/domain/habit-period-status-snapshot";
import type { HabitStreak } from "@/shared/domain/habit-streak";
import type { DailySummary } from "@/shared/domain/streak";
import { previewOpenDay } from "@/shared/domain/streak-engine";
import type { TodayState } from "@/shared/read-models/today-state";

export function buildHistoricalHabitsByDate(
  statuses: HabitPeriodStatusSnapshot[]
): Map<string, HabitWithStatus[]> {
  const habitsByDate = new Map<string, HabitWithStatus[]>();
  const sortedStatuses = statuses.toSorted(
    (left, right) =>
      left.sortOrder - right.sortOrder || left.habitId - right.habitId
  );

  for (const status of sortedStatuses) {
    const habit = toHabitWithStatus(status);
    for (
      let date = status.periodStart;
      date <= status.periodEnd;
      date = addDays(date, 1)
    ) {
      habitsByDate.set(date, [...(habitsByDate.get(date) ?? []), habit]);
    }
  }

  return habitsByDate;
}

function buildHabitStreaks(
  repository: SqliteAppRepository,
  dailyHabits: HabitWithStatus[],
  dayStatus: DayStatusKind | null
): Record<number, HabitStreak> {
  const persisted = repository.streaks.getPersistedHabitStreakStates(
    dailyHabits.map(({ id }) => id)
  );

  return Object.fromEntries(
    dailyHabits.map(({ completed, id }) => {
      const settled = persisted.find(({ habitId }) => habitId === id);
      const currentStreak =
        (settled?.currentStreak ?? 0) + (completed && !dayStatus ? 1 : 0);

      return [
        id,
        {
          bestStreak: Math.max(settled?.bestStreak ?? 0, currentStreak),
          currentStreak,
        },
      ];
    })
  );
}

function buildCategoryStreaks(
  repository: SqliteAppRepository,
  dailyHabits: HabitWithStatus[],
  dayStatus: DayStatusKind | null,
  habitCarryovers: HabitCarryover[]
): Record<HabitCategory, CategoryStreak> {
  const persisted = repository.streaks.getPersistedCategoryStreakStates();

  return Object.fromEntries(
    HABIT_CATEGORY_SLOTS.map(({ value: category }) => {
      const settled = persisted.find((state) => state.category === category);
      const settledStreak = settled?.currentStreak ?? 0;
      const habits = dailyHabits.filter((habit) => habit.category === category);
      const isBlocked =
        settledStreak > 0 &&
        habitCarryovers.some(
          (carryover) => carryover.category === category && !carryover.completed
        );
      const isComplete =
        dayStatus !== "rest" &&
        dayStatus !== "sick" &&
        habits.length > 0 &&
        habits.every(({ completed }) => completed) &&
        !isBlocked;
      const currentStreak = settledStreak + (isComplete ? 1 : 0);

      return [
        category,
        {
          bestStreak: Math.max(settled?.bestStreak ?? 0, currentStreak),
          category,
          currentStreak,
        },
      ];
    })
  ) as Record<HabitCategory, CategoryStreak>;
}

export function buildTodayState(
  repository: SqliteAppRepository,
  clock: Clock
): TodayState {
  const today = clock.todayKey();
  repository.history.ensureStatusRowsForDate(today);

  const habits = repository.history.getHabitsWithStatus(today);
  const dailyHabits = habits.filter(isDailyHabit);
  const dayStatus = repository.history.getDayStatus(today)?.kind ?? null;
  const habitCarryovers = repository.history.getHabitCarryoversForDate(today);
  const settledStreak = repository.streaks.getPersistedStreakState();
  const allCompleted =
    dailyHabits.length > 0 &&
    dailyHabits.every(({ completed }) => completed) &&
    (settledStreak.currentStreak === 0 ||
      habitCarryovers.every(({ completed }) => completed));
  const focusSeconds = repository.focusSessions
    .listSessionsInRange(today, today)
    .reduce((total, session) => total + session.durationSeconds, 0);
  const windDownActions =
    repository.windDownActions.getActionsWithStatus(today);
  const windDownCompletedCount = windDownActions.filter(
    ({ completed }) => completed
  ).length;

  return {
    categoryStreaks: buildCategoryStreaks(
      repository,
      dailyHabits,
      dayStatus,
      habitCarryovers
    ),
    date: today,
    dayStatus,
    focusMinutes: toFocusMinutes(focusSeconds),
    focusQuotaGoals: repository.history.getFocusQuotaGoalsWithStatus(today),
    habitCarryovers,
    habitStreaks: buildHabitStreaks(repository, dailyHabits, dayStatus),
    habits,
    settings: repository.settings.getSettings(),
    streak: {
      ...settledStreak,
      ...previewOpenDay(settledStreak, allCompleted, dayStatus),
    },
    windDown: {
      actions: windDownActions,
      completedCount: windDownCompletedCount,
      date: today,
      isComplete:
        windDownActions.length > 0 &&
        windDownCompletedCount === windDownActions.length,
      totalCount: windDownActions.length,
    },
  };
}

export function buildTodayPreviewSummary(
  todayState: TodayState,
  nowIso: string
): DailySummary {
  const dailyHabits = todayState.habits.filter(isDailyHabit);
  const allCompleted =
    dailyHabits.length > 0 && dailyHabits.every((habit) => habit.completed);

  return {
    allCompleted,
    completedAt: allCompleted ? nowIso : null,
    date: todayState.date,
    dayStatus: todayState.dayStatus,
    freezeUsed: false,
    streakCountAfterDay: todayState.streak.currentStreak,
  };
}

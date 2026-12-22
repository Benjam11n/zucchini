import { and, asc, desc, eq, gte, inArray, lte, or, sql } from "drizzle-orm";

import {
  dailySummary,
  dayStatus,
  focusSessions,
  habitCarryovers,
  habitPeriodStatus,
  habits,
} from "@/main/infra/db/schema";
import type { SqliteDatabaseClient } from "@/main/infra/db/sqlite-client";
import type { DayStatus, DayStatusKind } from "@/shared/domain/day-status";
import { toFocusMinutes } from "@/shared/domain/focus-session";
import type {
  FocusQuotaGoal,
  FocusQuotaGoalWithStatus,
} from "@/shared/domain/goal";
import {
  HABIT_FREQUENCY_DEFINITIONS,
  isHabitActiveOnDate,
} from "@/shared/domain/habit";
import type { Habit, HabitWithStatus } from "@/shared/domain/habit";
import type { HabitCarryover } from "@/shared/domain/habit-carryover";
import { getHabitPeriod } from "@/shared/domain/habit-period";
import { toHabitWithStatus } from "@/shared/domain/habit-period-status-snapshot";
import type { HabitPeriodStatusSnapshot } from "@/shared/domain/habit-period-status-snapshot";
import type { DailySummary } from "@/shared/domain/streak";

import type { SqliteFocusQuotaGoalRepository } from "./focus-quota-goal-repository";
import type { SqliteHabitsRepository } from "./habit-repository";
import {
  mapDailySummary,
  mapDayStatus,
  mapHabitPeriodStatusSnapshot,
} from "./mappers";

function isStatusFor(habit: Habit, date: string) {
  return and(
    eq(habitPeriodStatus.frequency, habit.frequency),
    eq(
      habitPeriodStatus.periodStart,
      getHabitPeriod(habit.frequency, date).start
    ),
    eq(habitPeriodStatus.habitId, habit.id)
  );
}

function isInPeriodContaining(date: string) {
  return or(
    ...HABIT_FREQUENCY_DEFINITIONS.map(({ value }) =>
      and(
        eq(habitPeriodStatus.frequency, value),
        eq(habitPeriodStatus.periodStart, getHabitPeriod(value, date).start)
      )
    )
  );
}

function toStatusRow(
  habit: Habit,
  date: string,
  completedCount: number
): typeof habitPeriodStatus.$inferInsert {
  const period = getHabitPeriod(habit.frequency, date);

  return {
    completed: completedCount >= habit.targetCount,
    completedCount,
    frequency: habit.frequency,
    habitCategory: habit.category,
    habitCreatedAt: habit.createdAt,
    habitId: habit.id,
    habitName: habit.name,
    habitSelectedWeekdays: habit.selectedWeekdays
      ? JSON.stringify(habit.selectedWeekdays)
      : null,
    habitSortOrder: habit.sortOrder,
    habitTargetCount: habit.targetCount,
    periodEnd: period.end,
    periodStart: period.start,
  };
}

export class SqliteHistoryRepository {
  private readonly client: SqliteDatabaseClient;
  private readonly habitsRepository: SqliteHabitsRepository;
  private readonly focusQuotaGoalRepository: SqliteFocusQuotaGoalRepository;

  constructor(
    client: SqliteDatabaseClient,
    habitsRepository: SqliteHabitsRepository,
    focusQuotaGoalRepository: SqliteFocusQuotaGoalRepository
  ) {
    this.client = client;
    this.habitsRepository = habitsRepository;
    this.focusQuotaGoalRepository = focusQuotaGoalRepository;
  }

  private getActiveHabits(date: string): Habit[] {
    const pausePeriods = this.habitsRepository.getPausePeriods();

    return this.habitsRepository.getHabits().filter((habit) =>
      isHabitActiveOnDate(
        habit,
        date,
        pausePeriods.filter(({ habitId }) => habitId === habit.id)
      )
    );
  }

  getHabitsWithStatus(date: string): HabitWithStatus[] {
    const statuses = this.client.db
      .select()
      .from(habitPeriodStatus)
      .where(isInPeriodContaining(date))
      .all();

    return this.getActiveHabits(date).map((habit) => {
      const status = statuses.find(
        ({ frequency, habitId }) =>
          habitId === habit.id && frequency === habit.frequency
      );

      return {
        ...habit,
        completed: status?.completed ?? false,
        completedCount: status?.completedCount ?? 0,
      };
    });
  }

  getHabitWithStatus(date: string, habitId: number): HabitWithStatus | null {
    return (
      this.getHabitsWithStatus(date).find(({ id }) => id === habitId) ?? null
    );
  }

  getDayStatus(date: string): DayStatus | null {
    const row = this.client.db
      .select()
      .from(dayStatus)
      .where(eq(dayStatus.date, date))
      .get();

    return row ? mapDayStatus(row) : null;
  }

  getHabitCarryoversForDate(targetDate: string): HabitCarryover[] {
    return this.client.db
      .select({ carryover: habitCarryovers, status: habitPeriodStatus })
      .from(habitCarryovers)
      .innerJoin(
        habitPeriodStatus,
        and(
          eq(habitPeriodStatus.habitId, habitCarryovers.habitId),
          eq(habitPeriodStatus.frequency, "daily"),
          eq(habitPeriodStatus.periodStart, habitCarryovers.sourceDate)
        )
      )
      .where(eq(habitCarryovers.targetDate, targetDate))
      .orderBy(
        asc(habitPeriodStatus.habitSortOrder),
        asc(habitPeriodStatus.habitId)
      )
      .all()
      .map(({ carryover, status }) => {
        const habit = toHabitWithStatus(mapHabitPeriodStatusSnapshot(status));

        return {
          ...habit,
          completed: carryover.completed,
          completedCount: carryover.completed ? habit.targetCount : 0,
          sourceDate: carryover.sourceDate,
          targetDate: carryover.targetDate,
        };
      });
  }

  getHistoricalHabitPeriodStatusesOverlappingRange(
    start: string,
    end: string
  ): HabitPeriodStatusSnapshot[] {
    return this.client.db
      .select()
      .from(habitPeriodStatus)
      .where(
        and(
          lte(habitPeriodStatus.periodStart, end),
          gte(habitPeriodStatus.periodEnd, start)
        )
      )
      .orderBy(
        asc(habitPeriodStatus.periodStart),
        asc(habitPeriodStatus.habitSortOrder),
        asc(habitPeriodStatus.habitId)
      )
      .all()
      .map(mapHabitPeriodStatusSnapshot);
  }

  getHabitPeriodStatusesEndingInRange(
    start: string,
    end: string
  ): HabitPeriodStatusSnapshot[] {
    return this.client.db
      .select()
      .from(habitPeriodStatus)
      .where(
        and(
          gte(habitPeriodStatus.periodEnd, start),
          lte(habitPeriodStatus.periodEnd, end)
        )
      )
      .orderBy(
        asc(habitPeriodStatus.periodEnd),
        asc(habitPeriodStatus.habitSortOrder),
        asc(habitPeriodStatus.habitId)
      )
      .all()
      .map(mapHabitPeriodStatusSnapshot);
  }

  ensureStatusRowsForDate(date: string): void {
    const rows = this.getActiveHabits(date).map((habit) =>
      toStatusRow(habit, date, 0)
    );
    if (rows.length > 0) {
      this.client.db
        .insert(habitPeriodStatus)
        .values(rows)
        .onConflictDoNothing()
        .run();
    }
  }

  removeStatusRowsForDate(date: string, habitId: number): void {
    this.client.db
      .delete(habitPeriodStatus)
      .where(
        and(eq(habitPeriodStatus.habitId, habitId), isInPeriodContaining(date))
      )
      .run();
  }

  createHabitCarryovers(
    sourceDate: string,
    targetDate: string,
    createdAt: string
  ): void {
    const { db } = this.client;
    const rows = db
      .select({ habitId: habitPeriodStatus.habitId })
      .from(habitPeriodStatus)
      .where(
        and(
          eq(habitPeriodStatus.frequency, "daily"),
          eq(habitPeriodStatus.periodStart, sourceDate),
          eq(habitPeriodStatus.completed, false),
          inArray(
            habitPeriodStatus.habitId,
            db
              .select({ id: habits.id })
              .from(habits)
              .where(eq(habits.isArchived, false))
          )
        )
      )
      .all()
      .map(({ habitId }) => ({ createdAt, habitId, sourceDate, targetDate }));

    if (rows.length > 0) {
      db.insert(habitCarryovers).values(rows).onConflictDoNothing().run();
    }
  }

  toggleHabitCarryover(
    targetDate: string,
    sourceDate: string,
    habitId: number,
    completedAt: string
  ): void {
    this.client.db
      .update(habitCarryovers)
      .set({
        completed: sql`not ${habitCarryovers.completed}`,
        completedAt: sql`case when ${habitCarryovers.completed} then null else ${completedAt} end`,
      })
      .where(
        and(
          eq(habitCarryovers.targetDate, targetDate),
          eq(habitCarryovers.sourceDate, sourceDate),
          eq(habitCarryovers.habitId, habitId)
        )
      )
      .run();
  }

  clearHabitCarryoversFromSourceDate(sourceDate: string): void {
    this.client.db
      .delete(habitCarryovers)
      .where(eq(habitCarryovers.sourceDate, sourceDate))
      .run();
  }

  toggleHabit(date: string, habitId: number, completedAt: string): void {
    const habit = this.getHabitWithStatus(date, habitId);
    if (!habit) {
      return;
    }

    this.client.db
      .update(habitPeriodStatus)
      .set({
        completed: !habit.completed,
        completedAt: habit.completed ? null : completedAt,
        completedCount: habit.completed ? 0 : habit.targetCount,
      })
      .where(isStatusFor(habit, date))
      .run();
  }

  adjustHabitProgress(
    date: string,
    habitId: number,
    delta: number,
    completedAt: string
  ): void {
    const habit = this.getHabitWithStatus(date, habitId);
    if (!habit || habit.frequency === "daily") {
      return;
    }

    const completedCount = Math.max(0, habit.completedCount + delta);
    const completed = completedCount >= habit.targetCount;

    this.client.db
      .update(habitPeriodStatus)
      .set({
        completed,
        completedAt: completed
          ? sql`coalesce(${habitPeriodStatus.completedAt}, ${completedAt})`
          : null,
        completedCount,
      })
      .where(isStatusFor(habit, date))
      .run();
  }

  setHabitProgress(
    date: string,
    habitId: number,
    completedCount: number
  ): void {
    const habit = this.getHabitWithStatus(date, habitId);
    if (!habit) {
      return;
    }

    this.client.db
      .update(habitPeriodStatus)
      .set(toStatusRow(habit, date, completedCount))
      .where(isStatusFor(habit, date))
      .run();
  }

  getSettledHistory(limit?: number): DailySummary[] {
    const query = this.client.db
      .select()
      .from(dailySummary)
      .orderBy(desc(dailySummary.date));

    return (limit === undefined ? query : query.limit(limit))
      .all()
      .map(mapDailySummary);
  }

  getDailySummariesInRange(start: string, end: string): DailySummary[] {
    return this.client.db
      .select()
      .from(dailySummary)
      .where(and(gte(dailySummary.date, start), lte(dailySummary.date, end)))
      .orderBy(asc(dailySummary.date))
      .all()
      .map(mapDailySummary);
  }

  getSettledHistoryYears(): number[] {
    return this.client.db
      .selectDistinct({
        year: sql<number>`cast(substr(${dailySummary.date}, 1, 4) as integer)`,
      })
      .from(dailySummary)
      .all()
      .map(({ year }) => year);
  }

  getTrackedDateRange(): {
    firstDate: string | null;
    latestDate: string | null;
  } {
    return this.client.db.get(sql`
      select min(first) as firstDate, max(latest) as latestDate
      from (
        select min(period_start) as first, max(period_end) as latest
        from habit_period_status
        union all
        select min(date), max(date) from daily_summary
      )
    `);
  }

  setDayStatus(date: string, kind: DayStatusKind, createdAt: string): void {
    this.client.db
      .insert(dayStatus)
      .values({ createdAt, date, kind })
      .onConflictDoUpdate({ set: { createdAt, kind }, target: dayStatus.date })
      .run();
  }

  clearDayStatus(date: string): void {
    this.client.db.delete(dayStatus).where(eq(dayStatus.date, date)).run();
  }

  saveDailySummary(summary: DailySummary): void {
    this.client.db
      .insert(dailySummary)
      .values(summary)
      .onConflictDoUpdate({ set: summary, target: dailySummary.date })
      .run();
  }

  getFocusQuotaGoalsWithStatus(date: string): FocusQuotaGoalWithStatus[] {
    return this.addFocusQuotaProgress(
      date,
      this.focusQuotaGoalRepository.getGoals()
    );
  }

  getHistoricalFocusQuotaGoalsWithStatus(
    date: string
  ): FocusQuotaGoalWithStatus[] {
    return this.addFocusQuotaProgress(
      date,
      this.focusQuotaGoalRepository.getGoalsOnDate(date)
    );
  }

  private addFocusQuotaProgress(
    date: string,
    goals: FocusQuotaGoal[]
  ): FocusQuotaGoalWithStatus[] {
    return goals.map((goal) => {
      const period = getHabitPeriod(goal.frequency, date);
      const completedMinutes = this.getFocusMinutesInRange(
        period.start,
        period.end
      );

      return {
        ...goal,
        completed: completedMinutes >= goal.targetMinutes,
        completedMinutes,
        kind: "focus-quota",
        periodEnd: period.end,
        periodStart: period.start,
      };
    });
  }

  private getFocusMinutesInRange(start: string, end: string): number {
    const row = this.client.db
      .select({
        totalSeconds: sql<number>`coalesce(sum(${focusSessions.durationSeconds}), 0)`,
      })
      .from(focusSessions)
      .where(
        and(
          gte(focusSessions.completedDate, start),
          lte(focusSessions.completedDate, end)
        )
      )
      .get();

    return toFocusMinutes(row?.totalSeconds ?? 0);
  }
}

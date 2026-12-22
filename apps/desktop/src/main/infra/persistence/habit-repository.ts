import { and, asc, eq, getTableColumns, isNull, sql } from "drizzle-orm";

import { habitPausePeriods, habits } from "@/main/infra/db/schema";
import type { SqliteDatabaseClient } from "@/main/infra/db/sqlite-client";
import {
  normalizeHabitTargetCount,
  normalizeHabitWeekdays,
} from "@/shared/domain/habit";
import type {
  Habit,
  HabitCategory,
  HabitFrequency,
  HabitPausePeriod,
  HabitWeekday,
} from "@/shared/domain/habit";

import { mapHabit } from "./mappers";

interface NewHabit {
  category: HabitCategory;
  frequency: HabitFrequency;
  name: string;
  selectedWeekdays?: HabitWeekday[] | null | undefined;
  targetCount?: number | null | undefined;
}

function serializeHabitWeekdays(
  selectedWeekdays: readonly HabitWeekday[] | null | undefined
): string | null {
  const weekdays = normalizeHabitWeekdays(selectedWeekdays);
  return weekdays ? JSON.stringify(weekdays) : null;
}

export class SqliteHabitsRepository {
  private readonly client: SqliteDatabaseClient;

  constructor(client: SqliteDatabaseClient) {
    this.client = client;
  }

  getHabits(): Habit[] {
    return this.client.db
      .select({
        ...getTableColumns(habits),
        pausedAt: sql<
          string | null
        >`(select paused_at from habit_pause_periods where habit_id = ${habits.id} and resumed_at is null order by paused_at desc, id desc limit 1)`,
      })
      .from(habits)
      .where(eq(habits.isArchived, false))
      .orderBy(asc(habits.sortOrder), asc(habits.id))
      .all()
      .map(mapHabit);
  }

  getHabitById(habitId: number): Habit | null {
    return this.getHabits().find(({ id }) => id === habitId) ?? null;
  }

  getPausePeriods(): HabitPausePeriod[] {
    return this.client.db.select().from(habitPausePeriods).all();
  }

  insertHabit(habit: NewHabit, createdAt: string): number {
    return this.client.db
      .insert(habits)
      .values({
        category: habit.category,
        createdAt,
        frequency: habit.frequency,
        name: habit.name,
        selectedWeekdays: serializeHabitWeekdays(habit.selectedWeekdays),
        sortOrder: 0,
        targetCount: normalizeHabitTargetCount(
          habit.frequency,
          habit.targetCount
        ),
      })
      .returning({ id: habits.id })
      .get().id;
  }

  private updateHabit(
    habitId: number,
    values: Partial<typeof habits.$inferInsert>
  ): void {
    this.client.db
      .update(habits)
      .set(values)
      .where(eq(habits.id, habitId))
      .run();
  }

  renameHabit(habitId: number, name: string): void {
    this.updateHabit(habitId, { name });
  }

  updateHabitCategory(habitId: number, category: HabitCategory): void {
    this.updateHabit(habitId, { category });
  }

  updateHabitFrequency(
    habitId: number,
    frequency: HabitFrequency,
    targetCount: number | null | undefined
  ): void {
    this.updateHabit(habitId, {
      frequency,
      selectedWeekdays: null,
      targetCount: normalizeHabitTargetCount(frequency, targetCount),
    });
  }

  updateHabitTargetCount(habitId: number, targetCount: number): void {
    const habit = this.getHabitById(habitId);
    if (habit) {
      this.updateHabit(habitId, {
        targetCount: normalizeHabitTargetCount(habit.frequency, targetCount),
      });
    }
  }

  updateHabitWeekdays(
    habitId: number,
    selectedWeekdays: HabitWeekday[] | null
  ): void {
    this.updateHabit(habitId, {
      selectedWeekdays: serializeHabitWeekdays(selectedWeekdays),
    });
  }

  pauseHabit(habitId: number, pausedAt: string): void {
    const habit = this.getHabitById(habitId);
    if (habit && !habit.pausedAt) {
      this.client.db
        .insert(habitPausePeriods)
        .values({ habitId, pausedAt })
        .run();
    }
  }

  resumeHabit(habitId: number, resumedAt: string): void {
    this.client.db
      .update(habitPausePeriods)
      .set({ resumedAt })
      .where(
        and(
          eq(habitPausePeriods.habitId, habitId),
          isNull(habitPausePeriods.resumedAt)
        )
      )
      .run();
  }

  setHabitArchived(habitId: number, isArchived: boolean): void {
    this.updateHabit(habitId, { isArchived });
  }

  reorderHabits(habitIds: number[]): void {
    for (const [sortOrder, habitId] of habitIds.entries()) {
      this.updateHabit(habitId, { sortOrder });
    }
  }
}

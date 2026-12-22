import { eq, inArray, sql } from "drizzle-orm";

import {
  categoryStreakState,
  habitStreakState,
  streakState,
} from "@/main/infra/db/schema";
import type { SqliteDatabaseClient } from "@/main/infra/db/sqlite-client";
import { APP_CONFIG } from "@/shared/config/app-config";
import type { PersistedCategoryStreakState } from "@/shared/domain/category-streak";
import { normalizeHabitCategory } from "@/shared/domain/habit";
import type { PersistedHabitStreakState } from "@/shared/domain/habit-streak";
import type { StreakState } from "@/shared/domain/streak";

const STREAK_STATE_ID = 1;

const REPLACE_STREAK_COLUMNS = {
  bestStreak: sql`excluded.best_streak`,
  currentStreak: sql`excluded.current_streak`,
  lastEvaluatedDate: sql`excluded.last_evaluated_date`,
};

export class SqliteStreakRepository {
  private readonly client: SqliteDatabaseClient;

  constructor(client: SqliteDatabaseClient) {
    this.client = client;
  }

  ensureInitialized(): void {
    this.client.db
      .insert(streakState)
      .values({
        availableFreezes: APP_CONFIG.streaks.initialAvailableFreezes,
        bestStreak: 0,
        currentStreak: 0,
        id: STREAK_STATE_ID,
      })
      .onConflictDoNothing()
      .run();
  }

  getPersistedStreakState(): StreakState {
    const row = this.client.db
      .select({
        availableFreezes: streakState.availableFreezes,
        bestStreak: streakState.bestStreak,
        currentStreak: streakState.currentStreak,
        lastEvaluatedDate: streakState.lastEvaluatedDate,
      })
      .from(streakState)
      .where(eq(streakState.id, STREAK_STATE_ID))
      .get();
    if (!row) {
      throw new Error("Streak state has not been initialized.");
    }

    return row;
  }

  savePersistedStreakState(state: StreakState): void {
    this.client.db
      .update(streakState)
      .set(state)
      .where(eq(streakState.id, STREAK_STATE_ID))
      .run();
  }

  getPersistedHabitStreakStates(
    habitIds: readonly number[]
  ): PersistedHabitStreakState[] {
    return this.client.db
      .select()
      .from(habitStreakState)
      .where(inArray(habitStreakState.habitId, [...habitIds]))
      .all();
  }

  savePersistedHabitStreakStates(states: PersistedHabitStreakState[]): void {
    this.client.db
      .insert(habitStreakState)
      .values(states)
      .onConflictDoUpdate({
        set: REPLACE_STREAK_COLUMNS,
        target: habitStreakState.habitId,
      })
      .run();
  }

  getPersistedCategoryStreakStates(): PersistedCategoryStreakState[] {
    return this.client.db
      .select()
      .from(categoryStreakState)
      .all()
      .map((row) => ({
        ...row,
        category: normalizeHabitCategory(row.category),
      }));
  }

  savePersistedCategoryStreakStates(
    states: PersistedCategoryStreakState[]
  ): void {
    this.client.db
      .insert(categoryStreakState)
      .values(states)
      .onConflictDoUpdate({
        set: REPLACE_STREAK_COLUMNS,
        target: categoryStreakState.category,
      })
      .run();
  }
}

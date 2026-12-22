import { and, asc, desc, eq, ne } from "drizzle-orm";

import { focusQuotaGoals } from "@/main/infra/db/schema";
import type { SqliteDatabaseClient } from "@/main/infra/db/sqlite-client";
import { normalizeGoalFrequency } from "@/shared/domain/goal";
import type { FocusQuotaGoal, GoalFrequency } from "@/shared/domain/goal";

function mapGoal(row: typeof focusQuotaGoals.$inferSelect): FocusQuotaGoal {
  return { ...row, frequency: normalizeGoalFrequency(row.frequency) };
}

export class SqliteFocusQuotaGoalRepository {
  private readonly client: SqliteDatabaseClient;

  constructor(client: SqliteDatabaseClient) {
    this.client = client;
  }

  getGoals(): FocusQuotaGoal[] {
    return this.client.db
      .select()
      .from(focusQuotaGoals)
      .where(eq(focusQuotaGoals.isArchived, false))
      .orderBy(asc(focusQuotaGoals.frequency), asc(focusQuotaGoals.id))
      .all()
      .map(mapGoal);
  }

  /** The newest goal per frequency that existed on `date`. */
  getGoalsOnDate(date: string): FocusQuotaGoal[] {
    const goals = this.client.db
      .select()
      .from(focusQuotaGoals)
      .orderBy(asc(focusQuotaGoals.frequency), desc(focusQuotaGoals.createdAt))
      .all()
      .map(mapGoal)
      .filter(
        ({ archivedAt, createdAt }) =>
          createdAt.slice(0, 10) <= date &&
          (archivedAt === null || archivedAt.slice(0, 10) > date)
      );

    return goals.filter(
      (goal, index) =>
        goals.findIndex(({ frequency }) => frequency === goal.frequency) ===
        index
    );
  }

  upsertGoal(
    frequency: GoalFrequency,
    targetMinutes: number,
    createdAt: string
  ): void {
    const existing = this.getGoals().find(
      (goal) => goal.frequency === frequency
    );
    if (existing?.targetMinutes === targetMinutes) {
      return;
    }

    if (existing) {
      this.archiveGoal(existing.id, createdAt);
    }

    this.client.db
      .insert(focusQuotaGoals)
      .values({ createdAt, frequency, targetMinutes })
      .run();
  }

  archiveGoal(goalId: number, archivedAt: string): void {
    this.client.db
      .update(focusQuotaGoals)
      .set({ archivedAt, isArchived: true })
      .where(eq(focusQuotaGoals.id, goalId))
      .run();
  }

  unarchiveGoal(goalId: number, restoredAt: string): void {
    const goal = this.client.db
      .select()
      .from(focusQuotaGoals)
      .where(eq(focusQuotaGoals.id, goalId))
      .get();
    if (!goal) {
      return;
    }

    this.client.db
      .update(focusQuotaGoals)
      .set({ archivedAt: restoredAt, isArchived: true })
      .where(
        and(
          eq(focusQuotaGoals.frequency, goal.frequency),
          eq(focusQuotaGoals.isArchived, false),
          ne(focusQuotaGoals.id, goalId)
        )
      )
      .run();
    this.client.db
      .update(focusQuotaGoals)
      .set({ archivedAt: null, isArchived: false })
      .where(eq(focusQuotaGoals.id, goalId))
      .run();
  }
}

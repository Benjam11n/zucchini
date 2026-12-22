import { and, asc, eq, sql } from "drizzle-orm";

import { windDownActions, windDownActionStatus } from "@/main/infra/db/schema";
import type { SqliteDatabaseClient } from "@/main/infra/db/sqlite-client";
import type { WindDownActionWithStatus } from "@/shared/domain/wind-down";

export class SqliteWindDownActionRepository {
  private readonly client: SqliteDatabaseClient;

  constructor(client: SqliteDatabaseClient) {
    this.client = client;
  }

  getActionsWithStatus(date: string): WindDownActionWithStatus[] {
    return this.client.db
      .select({ action: windDownActions, status: windDownActionStatus })
      .from(windDownActions)
      .leftJoin(
        windDownActionStatus,
        and(
          eq(windDownActionStatus.actionId, windDownActions.id),
          eq(windDownActionStatus.date, date)
        )
      )
      .orderBy(asc(windDownActions.sortOrder), asc(windDownActions.id))
      .all()
      .map(({ action, status }) => ({
        ...action,
        completed: status?.completed ?? false,
        completedAt: status?.completedAt ?? null,
      }));
  }

  createAction(name: string, createdAt: string): void {
    this.client.db
      .insert(windDownActions)
      .values({
        createdAt,
        name,
        sortOrder: sql`(select coalesce(max(sort_order), -1) + 1 from wind_down_actions)`,
      })
      .run();
  }

  renameAction(actionId: number, name: string): void {
    this.client.db
      .update(windDownActions)
      .set({ name })
      .where(eq(windDownActions.id, actionId))
      .run();
  }

  deleteAction(actionId: number): void {
    this.client.db
      .delete(windDownActionStatus)
      .where(eq(windDownActionStatus.actionId, actionId))
      .run();
    this.client.db
      .delete(windDownActions)
      .where(eq(windDownActions.id, actionId))
      .run();
  }

  toggleAction(date: string, actionId: number, toggledAt: string): void {
    const action = this.getActionsWithStatus(date).find(
      ({ id }) => id === actionId
    );
    if (!action) {
      return;
    }

    const status = {
      completed: !action.completed,
      completedAt: action.completed ? null : toggledAt,
    };
    this.client.db
      .insert(windDownActionStatus)
      .values({ actionId, date, ...status })
      .onConflictDoUpdate({
        set: status,
        target: [windDownActionStatus.date, windDownActionStatus.actionId],
      })
      .run();
  }
}

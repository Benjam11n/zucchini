import { focusTimerState } from "@/main/infra/db/schema";
import type { SqliteDatabaseClient } from "@/main/infra/db/sqlite-client";
import type { PersistedFocusTimerState } from "@/shared/domain/focus-timer";
import { persistedFocusTimerStateSchema } from "@/shared/domain/schemas/focus-timer";

export class SqliteFocusTimerStateRepository {
  private readonly client: SqliteDatabaseClient;

  constructor(client: SqliteDatabaseClient) {
    this.client = client;
  }

  getState(): PersistedFocusTimerState | null {
    const row = this.client.db.select().from(focusTimerState).get();
    if (!row) {
      return null;
    }

    const {
      id: _id,
      lastCompletedBreakCompletedAt: completedAt,
      lastCompletedBreakTimerSessionId: timerSessionId,
      lastCompletedBreakVariant: variant,
      ...state
    } = row;
    const result = persistedFocusTimerStateSchema.safeParse({
      ...state,
      lastCompletedBreak:
        completedAt && timerSessionId && variant
          ? { completedAt, timerSessionId, variant }
          : null,
    });

    return result.data ?? null;
  }

  saveState({
    lastCompletedBreak,
    ...state
  }: PersistedFocusTimerState): PersistedFocusTimerState {
    const row = {
      ...state,
      id: 1,
      lastCompletedBreakCompletedAt: lastCompletedBreak?.completedAt ?? null,
      lastCompletedBreakTimerSessionId:
        lastCompletedBreak?.timerSessionId ?? null,
      lastCompletedBreakVariant: lastCompletedBreak?.variant ?? null,
    };
    this.client.db
      .insert(focusTimerState)
      .values(row)
      .onConflictDoUpdate({ set: row, target: focusTimerState.id })
      .run();

    return { ...state, lastCompletedBreak };
  }
}

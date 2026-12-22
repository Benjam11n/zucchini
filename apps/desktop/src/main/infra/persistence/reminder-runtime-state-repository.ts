import { reminderRuntimeState } from "@/main/infra/db/schema";
import type { SqliteDatabaseClient } from "@/main/infra/db/sqlite-client";
import type { ReminderRuntimeState } from "@/shared/domain/reminder-runtime-state";
import { DEFAULT_REMINDER_RUNTIME_STATE } from "@/shared/domain/reminder-runtime-state";

export class SqliteReminderRuntimeStateRepository {
  private readonly client: SqliteDatabaseClient;

  constructor(client: SqliteDatabaseClient) {
    this.client = client;
  }

  getState(): ReminderRuntimeState {
    return (
      this.client.db.select().from(reminderRuntimeState).get() ??
      DEFAULT_REMINDER_RUNTIME_STATE
    );
  }

  saveState(state: ReminderRuntimeState): void {
    const row = { ...state, id: 1 };
    this.client.db
      .insert(reminderRuntimeState)
      .values(row)
      .onConflictDoUpdate({ set: row, target: reminderRuntimeState.id })
      .run();
  }
}

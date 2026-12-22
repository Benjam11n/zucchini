import { windDownRuntimeState } from "@/main/infra/db/schema";
import type { SqliteDatabaseClient } from "@/main/infra/db/sqlite-client";
import type { WindDownRuntimeState } from "@/shared/domain/wind-down-runtime-state";
import { DEFAULT_WIND_DOWN_RUNTIME_STATE } from "@/shared/domain/wind-down-runtime-state";

export class SqliteWindDownRuntimeStateRepository {
  private readonly client: SqliteDatabaseClient;

  constructor(client: SqliteDatabaseClient) {
    this.client = client;
  }

  getState(): WindDownRuntimeState {
    return (
      this.client.db.select().from(windDownRuntimeState).get() ??
      DEFAULT_WIND_DOWN_RUNTIME_STATE
    );
  }

  saveState(state: WindDownRuntimeState): void {
    const row = { ...state, id: 1 };
    this.client.db
      .insert(windDownRuntimeState)
      .values(row)
      .onConflictDoUpdate({ set: row, target: windDownRuntimeState.id })
      .run();
  }
}

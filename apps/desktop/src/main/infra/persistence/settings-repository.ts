import { eq } from "drizzle-orm";

import { settings } from "@/main/infra/db/schema";
import type { SqliteDatabaseClient } from "@/main/infra/db/sqlite-client";
import { appSettingsSchema } from "@/shared/domain/schemas/settings";
import { createDefaultAppSettings } from "@/shared/domain/settings";
import type { AppSettings } from "@/shared/domain/settings";

const SETTINGS_ROW_ID = 1;

function toSettingsRow({
  categoryPreferences,
  ...columns
}: AppSettings): typeof settings.$inferInsert {
  return {
    ...columns,
    categoryPreferences: JSON.stringify(categoryPreferences),
    id: SETTINGS_ROW_ID,
  };
}

function parseJson(value: string): unknown {
  try {
    return JSON.parse(value);
  } catch {
    return null;
  }
}

export class SqliteSettingsRepository {
  private readonly client: SqliteDatabaseClient;

  constructor(client: SqliteDatabaseClient) {
    this.client = client;
  }

  /** Settings that fail validation fall back to their defaults one by one. */
  getSettings(): AppSettings {
    const defaults = createDefaultAppSettings();
    const row = this.client.db.select().from(settings).get();
    if (!row) {
      return defaults;
    }

    const {
      id: _id,
      windDownTime: _windDownTime,
      categoryPreferences,
      ...columns
    } = row;
    const stored = {
      ...columns,
      categoryPreferences: parseJson(categoryPreferences),
    };
    const result = appSettingsSchema.safeParse(stored);
    if (result.success) {
      return result.data;
    }

    const invalidKeys = new Set(result.error.issues.map(({ path }) => path[0]));
    return {
      ...defaults,
      ...Object.fromEntries(
        Object.entries(stored).filter(([key]) => !invalidKeys.has(key))
      ),
    };
  }

  saveSettings(nextSettings: AppSettings): AppSettings {
    const row = toSettingsRow(nextSettings);
    // Only a finished backup may change the stored backup timestamp.
    const { autoBackupLastRunAt: _autoBackupLastRunAt, ...changes } = row;
    this.client.db
      .insert(settings)
      .values(row)
      .onConflictDoUpdate({ set: changes, target: settings.id })
      .run();

    return this.getSettings();
  }

  seedDefaults(): void {
    this.client.db
      .insert(settings)
      .values(toSettingsRow(createDefaultAppSettings()))
      .onConflictDoNothing()
      .run();
  }

  updateAutoBackupLastRunAt(timestamp: string): void {
    this.client.db
      .update(settings)
      .set({ autoBackupLastRunAt: timestamp })
      .where(eq(settings.id, SETTINGS_ROW_ID))
      .run();
  }
}

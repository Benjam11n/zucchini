import { settings } from "@/main/infra/db/schema";
import { createDefaultAppSettings } from "@/shared/domain/settings";
import type { AppSettings } from "@/shared/domain/settings";

import { SqliteAppRepository } from "./sqlite-app-repository";

const LAST_RUN_AT = "2026-03-30T14:15:16.789Z";

function createRepository() {
  const app = new SqliteAppRepository({ databasePath: ":memory:" });
  app.initializeSchema();
  app.seedDefaults();
  return { client: app.client, repository: app.settings };
}

describe("SqliteSettingsRepository", () => {
  it("starts with the default settings", () => {
    const { repository } = createRepository();

    expect(repository.getSettings()).toStrictEqual(createDefaultAppSettings());
  });

  it("round-trips settings and keeps them when defaults are seeded again", () => {
    const { repository } = createRepository();
    const customSettings: AppSettings = {
      ...createDefaultAppSettings(),
      autoBackupCadence: "daily",
      categoryPreferences: {
        fitness: { color: "#CC3355", icon: "heartPulse", label: "Movement" },
        nutrition: { color: "#66CC22", icon: "apple", label: "Fuel" },
        productivity: { color: "#22BBDD", icon: "brain", label: "Work" },
      },
      focusCyclesBeforeLongBreak: 7,
      reminderEnabled: false,
    };

    expect(repository.saveSettings(customSettings)).toStrictEqual(
      customSettings
    );
    repository.seedDefaults();
    expect(repository.getSettings()).toStrictEqual(customSettings);
  });

  it("replaces only the invalid stored settings with their defaults", () => {
    const { client, repository } = createRepository();
    client.db
      .update(settings)
      .set({
        autoBackupLastRunAt: "2026-03-30",
        categoryPreferences: "{not-json",
        focusCyclesBeforeLongBreak: 7,
        reminderTime: "25:00",
      })
      .run();

    expect(repository.getSettings()).toStrictEqual({
      ...createDefaultAppSettings(),
      focusCyclesBeforeLongBreak: 7,
    });
  });

  it("never lets a settings save change the last backup time", () => {
    const { repository } = createRepository();
    repository.updateAutoBackupLastRunAt(LAST_RUN_AT);

    const saved = repository.saveSettings({
      ...createDefaultAppSettings(),
      autoBackupCadence: "weekly",
      autoBackupLastRunAt: null,
    });

    expect(saved).toMatchObject({
      autoBackupCadence: "weekly",
      autoBackupLastRunAt: LAST_RUN_AT,
    });
  });
});

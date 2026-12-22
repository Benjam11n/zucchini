import fs from "node:fs";
import path from "node:path";

import type { Shell } from "electron";

import type { Logger } from "@/main/app/logger";
import type { SqliteAppRepository } from "@/main/infra/persistence/sqlite-app-repository";
import type { Clock } from "@/shared/domain/clock";
import type { AppSettings } from "@/shared/domain/settings";

const AUTO_BACKUP_FILENAME_PATTERN = /^zucchini-auto-\d{8}-\d{6}\.db$/u;
const DAY_MS = 24 * 60 * 60 * 1000;

function isBackupDue(
  { autoBackupCadence, autoBackupLastRunAt }: AppSettings,
  now: Date
): boolean {
  if (autoBackupCadence === "off" || !autoBackupLastRunAt) {
    return autoBackupCadence !== "off";
  }

  const intervalMs = autoBackupCadence === "daily" ? DAY_MS : 7 * DAY_MS;
  return now.getTime() - Date.parse(autoBackupLastRunAt) >= intervalMs;
}

export function getAutoBackupDirectory(databasePath: string): string {
  return path.join(path.dirname(databasePath), "Backups");
}

/** Newest first: the timestamp in the filename sorts chronologically. */
export function listAutoBackupFiles(backupDirectory: string): string[] {
  if (!fs.existsSync(backupDirectory)) {
    return [];
  }

  return fs
    .readdirSync(backupDirectory)
    .filter((filename) => AUTO_BACKUP_FILENAME_PATTERN.test(filename))
    .toSorted()
    .toReversed()
    .map((filename) => path.join(backupDirectory, filename));
}

export function createAutoBackupService({
  clock,
  log,
  repository,
  shell,
}: {
  clock: Pick<Clock, "now">;
  log: Pick<Logger, "warn">;
  repository: {
    client: Pick<
      SqliteAppRepository["client"],
      "exportBackup" | "getDatabasePath"
    >;
    settings: Pick<
      SqliteAppRepository["settings"],
      "updateAutoBackupLastRunAt"
    >;
  };
  shell: Pick<Shell, "openPath">;
}) {
  let isRunning = false;

  function ensureBackupDirectory(): string {
    const backupDirectory = getAutoBackupDirectory(
      repository.client.getDatabasePath()
    );
    fs.mkdirSync(backupDirectory, { recursive: true });
    return backupDirectory;
  }

  return {
    async openBackupFolder(): Promise<string> {
      const backupDirectory = ensureBackupDirectory();
      const errorMessage = await shell.openPath(backupDirectory);
      if (errorMessage) {
        throw new Error(errorMessage);
      }
      return backupDirectory;
    },

    /** Keeps only the newest backup. Failures are logged, never thrown. */
    async runIfDue(settings: AppSettings): Promise<void> {
      const now = clock.now();
      if (isRunning || !isBackupDue(settings, now)) {
        return;
      }

      isRunning = true;
      try {
        const backupDirectory = ensureBackupDirectory();
        const timestamp = now
          .toISOString()
          .slice(0, 19)
          .replaceAll(/[-:]/gu, "")
          .replace("T", "-");
        await repository.client.exportBackup(
          path.join(backupDirectory, `zucchini-auto-${timestamp}.db`)
        );
        repository.settings.updateAutoBackupLastRunAt(now.toISOString());
        for (const outdated of listAutoBackupFiles(backupDirectory).slice(1)) {
          fs.unlinkSync(outdated);
        }
      } catch (error) {
        log.warn("Auto backup failed.", error);
      } finally {
        isRunning = false;
      }
    },
  };
}

import { randomUUID } from "node:crypto";
import fs from "node:fs";
import path from "node:path";

import type { App, Dialog, Shell } from "electron";

import {
  getAutoBackupDirectory,
  listAutoBackupFiles,
} from "@/main/app/auto-backup";
import type { SqliteDatabaseClient } from "@/main/infra/db/sqlite-client";
import type { BackupRestorePreview } from "@/shared/contracts/api/desktop-api";
import type { Clock } from "@/shared/domain/clock";

const BACKUP_FILE_FILTERS = [
  { extensions: ["db", "sqlite", "sqlite3"], name: "Zucchini backups" },
];

export function createDataManagementActions({
  app,
  clock,
  dialog,
  onBeforeQuit,
  repository,
  service,
  shell,
}: {
  app: Pick<App, "quit" | "relaunch">;
  clock: Pick<Clock, "now" | "todayKey">;
  dialog: Pick<Dialog, "showOpenDialog" | "showSaveDialog">;
  onBeforeQuit: () => void;
  repository: Pick<
    SqliteDatabaseClient,
    | "exportBackup"
    | "exportCsvData"
    | "getDatabasePath"
    | "getDatabasePreview"
    | "replaceDatabase"
    | "resetDatabase"
    | "validateDatabase"
  >;
  service: { initialize: () => void };
  shell: Pick<Shell, "openPath">;
}) {
  // The renderer only gets an id, so it cannot restore an arbitrary file.
  const restorePaths = new Map<string, string>();

  function createRestorePreview(
    sourcePath: string,
    source: BackupRestorePreview["source"]
  ): BackupRestorePreview {
    repository.validateDatabase(sourcePath);

    const { mtime, size } = fs.statSync(sourcePath);
    const restoreId = randomUUID();
    restorePaths.set(restoreId, sourcePath);

    return {
      ...repository.getDatabasePreview(sourcePath),
      fileName: path.basename(sourcePath),
      filePath: sourcePath,
      modifiedAt: mtime.toISOString(),
      restoreId,
      sizeBytes: size,
      source,
    };
  }

  function quit(): void {
    // The dev runner restarts Electron itself.
    if (!process.env["VITE_DEV_SERVER_URL"]) {
      app.relaunch();
    }
    onBeforeQuit();
    app.quit();
  }

  return {
    async chooseBackupForRestore(): Promise<BackupRestorePreview | null> {
      const {
        canceled,
        filePaths: [sourcePath],
      } = await dialog.showOpenDialog({
        buttonLabel: "Preview backup",
        filters: BACKUP_FILE_FILTERS,
        properties: ["openFile"],
        title: "Choose Zucchini backup to restore",
      });

      return canceled || !sourcePath
        ? null
        : createRestorePreview(sourcePath, "file");
    },

    clearData(): boolean {
      repository.resetDatabase();
      quit();
      return true;
    },

    async exportBackup(): Promise<string | null> {
      service.initialize();

      const { canceled, filePath } = await dialog.showSaveDialog({
        defaultPath: `zucchini-backup-${clock.todayKey().replaceAll("-", "")}.db`,
        filters: BACKUP_FILE_FILTERS,
        title: "Export Zucchini backup",
      });
      if (canceled || !filePath) {
        return null;
      }

      await repository.exportBackup(filePath);
      return filePath;
    },

    async exportCsvData(): Promise<string | null> {
      service.initialize();

      const folderName = `zucchini-csv-export-${clock.todayKey().replaceAll("-", "")}`;
      const {
        canceled,
        filePaths: [selectedPath],
      } = await dialog.showOpenDialog({
        buttonLabel: "Export CSV",
        defaultPath: folderName,
        properties: ["openDirectory", "createDirectory"],
        title: "Export Zucchini CSV data",
      });
      if (canceled || !selectedPath) {
        return null;
      }

      const exportPath =
        path.basename(selectedPath) === folderName
          ? selectedPath
          : path.join(selectedPath, folderName);
      repository.exportCsvData(exportPath);
      return exportPath;
    },

    getLatestAutoBackupRestorePreview(): BackupRestorePreview | null {
      const [latest] = listAutoBackupFiles(
        getAutoBackupDirectory(repository.getDatabasePath())
      );
      return latest ? createRestorePreview(latest, "auto") : null;
    },

    async openDataFolder(): Promise<string> {
      service.initialize();

      const folderPath = path.dirname(repository.getDatabasePath());
      const errorMessage = await shell.openPath(folderPath);
      if (errorMessage) {
        throw new Error(errorMessage);
      }
      return folderPath;
    },

    async restoreBackup(restoreId: string): Promise<boolean> {
      const sourcePath = restorePaths.get(restoreId);
      if (!sourcePath) {
        throw new Error("Choose the backup again before restoring.");
      }

      restorePaths.delete(restoreId);
      repository.validateDatabase(sourcePath);
      const timestamp = clock.now().toISOString().replaceAll(/\D/gu, "");
      await repository.exportBackup(
        path.join(
          path.dirname(repository.getDatabasePath()),
          `zucchini-before-import-${timestamp}.db`
        )
      );
      repository.replaceDatabase(sourcePath);
      quit();
      return true;
    },
  };
}

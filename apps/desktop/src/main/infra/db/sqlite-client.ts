import fs from "node:fs";
import path from "node:path";
import { backup, DatabaseSync } from "node:sqlite";

import { exportCsvData } from "./csv-export";
import {
  getDatabasePreview,
  replaceDatabase,
  runWithDatabaseError,
  validateDatabase,
} from "./database-transfer";
import { getElectronApp } from "./electron-app";
import { createDrizzle } from "./node-sqlite";
import type { DrizzleDatabase } from "./node-sqlite";

export class SqliteDatabaseClient {
  private database: DatabaseSync | null = null;
  private drizzleDb: DrizzleDatabase | null = null;
  private readonly databasePath: string | undefined;

  constructor(options: { databasePath?: string } = {}) {
    this.databasePath = options.databasePath;
  }

  getDatabasePath(): string {
    if (this.databasePath) {
      fs.mkdirSync(path.dirname(this.databasePath), { recursive: true });
      return this.databasePath;
    }

    const electronApp = getElectronApp();
    if (!electronApp) {
      throw new Error(
        "Electron app paths are unavailable. Pass an explicit databasePath."
      );
    }

    const userData = electronApp.getPath("userData");
    fs.mkdirSync(userData, { recursive: true });
    return path.join(userData, "zucchini.db");
  }

  run = runWithDatabaseError;

  transaction<A>(label: string, execute: () => A): A {
    return runWithDatabaseError(label, () => this.db.transaction(execute));
  }

  getSqlite(): DatabaseSync {
    this.database ??= new DatabaseSync(this.getDatabasePath(), {
      timeout: 5000,
    });
    return this.database;
  }

  get db(): DrizzleDatabase {
    this.drizzleDb ??= createDrizzle(this.getSqlite());
    return this.drizzleDb;
  }

  async exportBackup(destinationPath: string): Promise<void> {
    await backup(this.getSqlite(), destinationPath);
  }

  exportCsvData(destinationPath: string): void {
    exportCsvData(this.getSqlite(), destinationPath);
  }

  validateDatabase = validateDatabase;

  getDatabasePreview = getDatabasePreview;

  replaceDatabase(sourcePath: string): void {
    replaceDatabase(sourcePath, this.getDatabasePath(), () => this.close());
  }

  resetDatabase(): void {
    const databasePath = this.getDatabasePath();

    this.close();

    for (const suffix of ["", "-shm", "-wal"]) {
      fs.rmSync(`${databasePath}${suffix}`, { force: true });
    }
  }

  close(): void {
    this.drizzleDb = null;
    this.database?.close();
    this.database = null;
  }
}

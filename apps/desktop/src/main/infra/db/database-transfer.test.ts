import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";

import { exportCsvData } from "./csv-export";
import { getDatabasePreview, validateDatabase } from "./database-transfer";
import { runMigrations } from "./migrations";
import { SqliteDatabaseClient } from "./sqlite-client";

let tempDir: string;
let backupPath: string;

beforeEach(() => {
  tempDir = fs.mkdtempSync(path.join(os.tmpdir(), "zucchini-transfer-test-"));
  backupPath = path.join(tempDir, "backup.db");
  const client = new SqliteDatabaseClient({ databasePath: backupPath });
  runMigrations(client);
  client.close();
});

afterEach(() => {
  fs.rmSync(tempDir, { force: true, recursive: true });
});

function editBackup(sql: string): void {
  const database = new DatabaseSync(backupPath);
  database.exec("pragma foreign_keys = off");
  database.exec(sql);
  database.close();
}

describe(validateDatabase, () => {
  it("accepts a zucchini backup", () => {
    expect(() => validateDatabase(backupPath)).not.toThrow();
  });

  it("accepts legacy backups without habit completion timestamps", () => {
    editBackup("alter table habit_period_status drop column completed_at");

    expect(() => validateDatabase(backupPath)).not.toThrow();
  });

  it("rejects files that are not sqlite databases", () => {
    fs.writeFileSync(backupPath, "not a database".repeat(100));

    expect(() => validateDatabase(backupPath)).toThrow("not a database");
  });

  it.each([
    ["drop table settings", "Backup is missing the Zucchini settings table"],
    [
      'create table "../outside" (value text)',
      "Backup contains an unexpected table: ../outside",
    ],
    [
      "alter table settings drop column theme_mode",
      "Backup is missing the Zucchini settings.theme_mode column",
    ],
  ])("rejects a backup after %s", (sql, message) => {
    editBackup(sql);

    expect(() => validateDatabase(backupPath)).toThrow(message);
  });
});

describe(getDatabasePreview, () => {
  beforeEach(() => {
    editBackup(`
      insert into habits (id, name, category, frequency, target_count, sort_order, is_archived, created_at) values
        (1, 'Old', 'fitness', 'daily', 1, 0, 1, '2026-03-01T00:00:00.000Z'),
        (2, '6500 steps', 'fitness', 'weekly', 3, 1, 0, '2026-03-01T00:00:00.000Z');
      insert into habit_pause_periods (habit_id, paused_at) values (2, '2026-03-29T12:00:00.000Z');
      insert into habit_period_status (habit_id, habit_name, habit_category, habit_created_at, habit_sort_order, frequency, period_start, period_end, completed, completed_at) values
        (2, '6500 steps', 'fitness', '2026-03-01T00:00:00.000Z', 1, 'weekly', '2026-03-23', '2026-03-29', 1, '2026-03-30T14:15:16.789Z'),
        (2, '6500 steps', 'fitness', '2026-03-01T00:00:00.000Z', 1, 'weekly', '2026-03-30', '2026-04-05', 0, null);
    `);
  });

  it("returns counts, active habits, and the latest activity date", () => {
    expect(getDatabasePreview(backupPath)).toStrictEqual({
      completedHabitCount: 1,
      focusSessionCount: 0,
      habitCount: 2,
      habitPreviewTotalCount: 1,
      habits: [
        {
          category: "fitness",
          frequency: "weekly",
          id: 2,
          name: "6500 steps",
          pausedAt: "2026-03-29T12:00:00.000Z",
          selectedWeekdays: null,
          sortOrder: 1,
          targetCount: 3,
        },
      ],
      latestActivityDate: "2026-03-30",
    });
  });

  it("previews legacy backups without completion timestamps", () => {
    editBackup("alter table habit_period_status drop column completed_at");

    expect(getDatabasePreview(backupPath).latestActivityDate).toBe(
      "2026-03-23"
    );
  });
});

describe(exportCsvData, () => {
  it("escapes delimiters and neutralizes spreadsheet formulas", () => {
    const database = new DatabaseSync(":memory:");
    database.exec(
      'create table habits (id, name, target_count); create table "../outside" (value)'
    );
    const insert = database.prepare("insert into habits values (?, ?, ?)");
    insert.run(1, '=IMPORTXML("https://example.com")', 1);
    insert.run(2, "+SUM(1,2)", -5);
    insert.run(3, "-formula", null);
    insert.run(4, "@cmd", 4);
    insert.run(5, "\tindented", 5);
    insert.run(6, "\rcarriage", 6);
    insert.run(7, 'comma, quote " and\nnewline', 7);

    const exportPath = path.join(tempDir, "csv");
    exportCsvData(database, exportPath);
    database.close();

    expect(fs.existsSync(path.join(tempDir, "outside.csv"))).toBe(false);
    expect(fs.readdirSync(exportPath)).toStrictEqual(["habits.csv"]);
    expect(fs.readFileSync(path.join(exportPath, "habits.csv"), "utf-8")).toBe(
      [
        "id,name,target_count",
        '1,"\'=IMPORTXML(""https://example.com"")",1',
        '2,"\'+SUM(1,2)",-5',
        "3,'-formula,",
        "4,'@cmd,4",
        "5,'\tindented,5",
        '6,"\'\rcarriage",6',
        '7,"comma, quote "" and\nnewline",7',
        "",
      ].join("\n")
    );
  });
});

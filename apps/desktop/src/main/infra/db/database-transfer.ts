import fs from "node:fs";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";

import { DatabaseError } from "@/main/ports/database-error";
import type { BackupDatabasePreview } from "@/shared/contracts/api/desktop-api";

const REQUIRED_BACKUP_SCHEMA = {
  daily_summary: [
    "all_completed",
    "completed_at",
    "date",
    "day_status",
    "freeze_used",
    "streak_count_after_day",
  ],
  day_status: ["created_at", "date", "kind"],
  focus_quota_goals: [
    "archived_at",
    "created_at",
    "frequency",
    "id",
    "is_archived",
    "target_minutes",
  ],
  focus_sessions: [
    "completed_at",
    "completed_date",
    "duration_seconds",
    "entry_kind",
    "id",
    "started_at",
    "timer_session_id",
  ],
  focus_timer_state: [
    "break_variant",
    "completed_focus_cycles",
    "cycle_id",
    "ends_at",
    "focus_duration_ms",
    "id",
    "last_completed_break_completed_at",
    "last_completed_break_timer_session_id",
    "last_completed_break_variant",
    "last_updated_at",
    "phase",
    "remaining_ms",
    "started_at",
    "status",
    "timer_session_id",
  ],
  habit_period_status: [
    "completed",
    "completed_count",
    "frequency",
    "habit_category",
    "habit_created_at",
    "habit_id",
    "habit_name",
    "habit_selected_weekdays",
    "habit_sort_order",
    "habit_target_count",
    "period_end",
    "period_start",
  ],
  habit_streak_state: [
    "best_streak",
    "current_streak",
    "habit_id",
    "last_evaluated_date",
  ],
  habits: [
    "category",
    "created_at",
    "frequency",
    "id",
    "is_archived",
    "name",
    "selected_weekdays",
    "sort_order",
    "target_count",
  ],
  reminder_runtime_state: [
    "id",
    "last_midnight_warning_sent_at",
    "last_missed_reminder_sent_at",
    "last_reminder_sent_at",
    "snoozed_until",
  ],
  settings: [
    "category_preferences",
    "focus_cycles_before_long_break",
    "focus_default_duration_seconds",
    "focus_long_break_seconds",
    "focus_short_break_seconds",
    "id",
    "launch_at_login",
    "minimize_to_tray",
    "reminder_enabled",
    "reminder_snooze_minutes",
    "reminder_time",
    "reset_focus_timer_shortcut",
    "theme_mode",
    "toggle_focus_timer_shortcut",
    "wind_down_time",
  ],
  streak_state: [
    "available_freezes",
    "best_streak",
    "current_streak",
    "id",
    "last_evaluated_date",
  ],
  wind_down_action_status: ["action_id", "completed", "completed_at", "date"],
  wind_down_actions: ["created_at", "id", "name", "sort_order"],
  wind_down_runtime_state: ["id", "last_reminder_sent_at"],
} as const;

export const ZUCCHINI_TABLE_NAMES = [
  "category_streak_state",
  "daily_summary",
  "day_status",
  "focus_quota_goals",
  "focus_sessions",
  "focus_timer_state",
  "habit_carryovers",
  "habit_pause_periods",
  "habit_period_status",
  "habit_streak_state",
  "habits",
  "reminder_runtime_state",
  "settings",
  "streak_state",
  "wind_down_action_status",
  "wind_down_actions",
  "wind_down_runtime_state",
] as const;

const ALLOWED_BACKUP_TABLE_NAME_SET = new Set<string>([
  ...ZUCCHINI_TABLE_NAMES,
  "__drizzle_migrations",
]);

interface BackupDatabaseHabitRow {
  category: string;
  frequency: string;
  id: number;
  name: string;
  pausedAt: string | null;
  selectedWeekdays: string | null;
  sortOrder: number;
  targetCount: number;
}

const BACKUP_HABIT_PREVIEW_LIMIT = 30;

/** Returns no columns when the table does not exist. */
export function getColumnNames(
  database: DatabaseSync,
  tableName: string
): string[] {
  return database
    .prepare("select name from pragma_table_info(?)")
    .all(tableName)
    .map(({ name }) => String(name));
}

function readValue<T>(database: DatabaseSync, sql: string): T {
  return Object.values(database.prepare(sql).get() ?? {})[0] as T;
}

function parseBackupHabitWeekdays(value: string | null): number[] | null {
  if (!value) {
    return null;
  }

  try {
    const parsed = JSON.parse(value) as unknown;
    if (
      Array.isArray(parsed) &&
      parsed.every((weekday) => typeof weekday === "number")
    ) {
      return parsed;
    }
  } catch {
    return null;
  }

  return null;
}

export function runWithDatabaseError<A>(label: string, execute: () => A): A {
  try {
    return execute();
  } catch (error) {
    throw new DatabaseError(label, error);
  }
}

function readBackup<A>(
  label: string,
  sourcePath: string,
  read: (database: DatabaseSync) => A
): A {
  return runWithDatabaseError(label, () => {
    const database = new DatabaseSync(sourcePath, { readOnly: true });

    try {
      return read(database);
    } finally {
      database.close();
    }
  });
}

export function validateDatabase(sourcePath: string): void {
  readBackup("validateDatabase", sourcePath, (database) => {
    if (readValue(database, "pragma integrity_check(1)") !== "ok") {
      throw new Error("SQLite integrity check failed.");
    }

    const tableNames = database
      .prepare(
        "select name from sqlite_master where type = 'table' and name not like 'sqlite_%'"
      )
      .all()
      .map(({ name }) => String(name));
    const unexpectedTable = tableNames.find(
      (tableName) => !ALLOWED_BACKUP_TABLE_NAME_SET.has(tableName)
    );
    if (unexpectedTable) {
      throw new Error(
        `Backup contains an unexpected table: ${unexpectedTable}.`
      );
    }

    for (const [tableName, requiredColumns] of Object.entries(
      REQUIRED_BACKUP_SCHEMA
    )) {
      if (!tableNames.includes(tableName)) {
        throw new Error(`Backup is missing the Zucchini ${tableName} table.`);
      }

      const columnNames = getColumnNames(database, tableName);
      const missingColumn = requiredColumns.find(
        (columnName) => !columnNames.includes(columnName)
      );
      if (missingColumn) {
        throw new Error(
          `Backup is missing the Zucchini ${tableName}.${missingColumn} column.`
        );
      }
    }
  });
}

export function getDatabasePreview(sourcePath: string): BackupDatabasePreview {
  return readBackup("getDatabasePreview", sourcePath, (database) => {
    const count = (from: string) =>
      readValue<number>(database, `select count(*) from ${from}`);

    let pausedAtSelection = "null";
    if (getColumnNames(database, "habit_pause_periods").length > 0) {
      pausedAtSelection =
        "(select paused_at from habit_pause_periods where habit_id = habits.id and resumed_at is null order by paused_at desc, id desc limit 1)";
    } else if (getColumnNames(database, "habits").includes("paused_at")) {
      pausedAtSelection = "paused_at";
    }
    const habitRows = database
      .prepare(
        `select id, name, category, frequency, selected_weekdays as selectedWeekdays, sort_order as sortOrder, target_count as targetCount, ${pausedAtSelection} as pausedAt
           from habits
           where is_archived = 0
           order by sort_order asc, id asc
           limit ?`
      )
      .all(BACKUP_HABIT_PREVIEW_LIMIT) as unknown as BackupDatabaseHabitRow[];

    const hasCompletedAt = getColumnNames(
      database,
      "habit_period_status"
    ).includes("completed_at");
    const activityDates = [
      hasCompletedAt
        ? readValue<string | null>(
            database,
            "select substr(max(completed_at), 1, 10) from habit_period_status"
          )
        : null,
      readValue<string | null>(
        database,
        "select max(period_start) from habit_period_status where completed = 1 or completed_count > 0"
      ),
      readValue<string | null>(
        database,
        "select max(completed_date) from focus_sessions"
      ),
    ];

    return {
      completedHabitCount: count("habit_period_status where completed = 1"),
      focusSessionCount: count("focus_sessions"),
      habitCount: count("habits"),
      habitPreviewTotalCount: count("habits where is_archived = 0"),
      habits: habitRows.map((row) => ({
        ...row,
        selectedWeekdays: parseBackupHabitWeekdays(row.selectedWeekdays),
      })),
      latestActivityDate:
        activityDates
          .filter((date) => date !== null)
          .toSorted()
          .at(-1) ?? null,
    };
  });
}

export function replaceDatabase(
  sourcePath: string,
  databasePath: string,
  close: () => void
): void {
  if (path.resolve(sourcePath) === path.resolve(databasePath)) {
    return;
  }
  close();
  fs.rmSync(`${databasePath}-shm`, { force: true });
  fs.rmSync(`${databasePath}-wal`, { force: true });
  fs.copyFileSync(sourcePath, databasePath);
}

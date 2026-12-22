import type { DatabaseSync, StatementResultingChanges } from "node:sqlite";

import { BetterSQLiteSession } from "drizzle-orm/better-sqlite3/session";
import { BaseSQLiteDatabase, SQLiteSyncDialect } from "drizzle-orm/sqlite-core";

export type DrizzleDatabase = BaseSQLiteDatabase<
  "sync",
  StatementResultingChanges
>;

/** Nests as a savepoint, because SQLite cannot nest transactions. */
function runInTransaction<A>(database: DatabaseSync, execute: () => A): A {
  const [begin, commit, rollback] = database.isTransaction
    ? [
        "savepoint nested",
        "release nested",
        "rollback to nested; release nested",
      ]
    : ["begin", "commit", "rollback"];

  database.exec(begin);
  try {
    const result = execute();
    database.exec(commit);
    return result;
  } catch (error) {
    // SQLite rolls back by itself after some errors, such as a full disk.
    if (database.isTransaction) {
      database.exec(rollback);
    }
    throw error;
  }
}

/**
 * Runs Drizzle's better-sqlite3 session on Node's built-in SQLite. Replace it
 * with `drizzle-orm/node-sqlite` once Drizzle 1.0 is stable.
 */
export function createDrizzle(database: DatabaseSync): DrizzleDatabase {
  const client = {
    prepare: (sql: string) => {
      const statement = database.prepare(sql);
      return Object.assign(statement, {
        raw: () => {
          statement.setReturnArrays(true);
          return statement;
        },
      });
    },
    transaction: <T, A>(execute: (transaction: T) => A) => ({
      deferred: (transaction: T) =>
        runInTransaction(database, () => execute(transaction)),
    }),
  };
  const dialect = new SQLiteSyncDialect();
  const session = new BetterSQLiteSession(
    client as unknown as ConstructorParameters<typeof BetterSQLiteSession>[0],
    dialect,
    undefined
  );

  return new BaseSQLiteDatabase(
    "sync",
    dialect,
    session,
    undefined
  ) as DrizzleDatabase;
}

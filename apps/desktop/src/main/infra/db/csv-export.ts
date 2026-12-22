import fs from "node:fs";
import path from "node:path";
import type { DatabaseSync, SQLOutputValue } from "node:sqlite";

import {
  getColumnNames,
  runWithDatabaseError,
  ZUCCHINI_TABLE_NAMES,
} from "./database-transfer";

const SPREADSHEET_FORMULA_PREFIX_PATTERN = /^[=+\-@\t\r]/u;

function serializeCsvCell(value: SQLOutputValue): string {
  if (value === null) {
    return "";
  }

  let text =
    value instanceof Uint8Array
      ? Buffer.from(value).toString("base64")
      : String(value);

  if (
    typeof value === "string" &&
    SPREADSHEET_FORMULA_PREFIX_PATTERN.test(text)
  ) {
    text = `'${text}`;
  }

  if (!/[",\r\n]/u.test(text)) {
    return text;
  }

  return `"${text.replaceAll('"', '""')}"`;
}

function serializeCsvRow(values: SQLOutputValue[]): string {
  return values.map(serializeCsvCell).join(",");
}

export function exportCsvData(
  database: DatabaseSync,
  destinationPath: string
): void {
  runWithDatabaseError("exportCsvData", () => {
    fs.mkdirSync(destinationPath, { recursive: true });

    for (const tableName of ZUCCHINI_TABLE_NAMES) {
      const columnNames = getColumnNames(database, tableName);
      if (columnNames.length === 0) {
        continue;
      }

      const rows = database.prepare(`select * from ${tableName}`).all();
      const csvRows = [
        serializeCsvRow(columnNames),
        ...rows.map((row) =>
          serializeCsvRow(
            columnNames.map((columnName) => row[columnName] ?? null)
          )
        ),
      ];

      fs.writeFileSync(
        path.join(destinationPath, `${tableName}.csv`),
        `${csvRows.join("\n")}\n`
      );
    }
  });
}

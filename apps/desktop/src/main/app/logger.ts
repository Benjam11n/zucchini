import { appendFileSync, mkdirSync } from "node:fs";
import path from "node:path";

import type { App } from "electron";

export type Logger = ReturnType<typeof createDesktopLogger>;

// Errors have no enumerable properties, so JSON would drop them.
function serializeErrors(_key: string, value: unknown): unknown {
  return value instanceof Error
    ? { message: value.message, name: value.name, stack: value.stack }
    : value;
}

/** Writes one JSON record per line to the console and `main.log`. */
export function createDesktopLogger(app: Pick<App, "getPath">) {
  function write(
    level: "error" | "info" | "warn",
    message: unknown,
    details: unknown[]
  ): void {
    const line = `${JSON.stringify(
      { details, level, message, timestamp: new Date().toISOString() },
      serializeErrors
    )}\n`;
    (level === "error" ? process.stderr : process.stdout).write(line);

    try {
      const logDirectory = app.getPath("logs");
      mkdirSync(logDirectory, { recursive: true });
      appendFileSync(path.join(logDirectory, "main.log"), line);
    } catch (error) {
      process.stderr.write(`Failed to write the log file: ${String(error)}\n`);
    }
  }

  return {
    error: (message?: unknown, ...details: unknown[]) =>
      write("error", message, details),
    info: (message?: unknown, ...details: unknown[]) =>
      write("info", message, details),
    warn: (message?: unknown, ...details: unknown[]) =>
      write("warn", message, details),
  };
}

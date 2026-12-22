import type { App, Dialog } from "electron";

import type { Logger } from "@/main/app/logger";

const FATAL_ERROR_TITLE = "Zucchini needs to close";
const FATAL_ERROR_MESSAGE =
  "Zucchini hit an unexpected desktop error and will close. Please reopen the app.";

interface CreateFatalErrorReporterOptions {
  app: Pick<App, "exit" | "isReady">;
  cleanup: () => void;
  dialog: Pick<Dialog, "showErrorBox">;
  log: Pick<Logger, "error">;
}

export function normalizeFatalError(error: unknown): Error {
  if (error instanceof Error) {
    return error;
  }

  if (typeof error === "string") {
    return new Error(error);
  }

  try {
    return new Error(JSON.stringify(error));
  } catch {
    return new Error(String(error));
  }
}

export function createFatalErrorReporter({
  app,
  cleanup,
  dialog,
  log,
}: CreateFatalErrorReporterOptions) {
  let hasHandledFatalError = false;

  return (
    context: "uncaughtException" | "unhandledRejection",
    error: unknown
  ): void => {
    const normalizedError = normalizeFatalError(error);

    log.error(
      `Fatal ${context} in the Electron main process.`,
      normalizedError
    );

    if (hasHandledFatalError) {
      return;
    }

    hasHandledFatalError = true;

    if (app.isReady()) {
      dialog.showErrorBox(FATAL_ERROR_TITLE, FATAL_ERROR_MESSAGE);
    }

    cleanup();
    app.exit(1);
  };
}

import type { AppUpdater } from "electron-updater";

import type { Logger } from "@/main/app/logger";
import { APP_UPDATER_CHANNELS } from "@/shared/contracts/app-updater";
import type { AppUpdateState } from "@/shared/contracts/app-updater";
import type { AppIpcResponse } from "@/shared/contracts/ipc/app-errors";

const UPDATE_CHECK_DELAY_MS = 15_000;
const UPDATE_CHECK_INTERVAL_MS = 6 * 60 * 60 * 1000;
const UPDATE_ERROR_MESSAGE = "Zucchini could not complete the update action.";

type AppUpdateSupportMode = "development" | "disabled" | "production";

export function resolveAppUpdateSupportMode({
  appIsPackaged,
  hasConfigFile,
  hasDevConfigFile,
  platform,
}: {
  appIsPackaged: boolean;
  hasConfigFile: boolean;
  hasDevConfigFile: boolean;
  platform: NodeJS.Platform;
}): AppUpdateSupportMode {
  if (platform !== "win32") {
    return "disabled";
  }

  if (appIsPackaged) {
    return hasConfigFile ? "production" : "disabled";
  }

  return hasDevConfigFile ? "development" : "disabled";
}

/** Registers the updater IPC handlers and starts checking for updates. */
export function registerAppUpdater({
  broadcastState,
  currentVersion,
  ipcMain,
  log,
  markQuitting,
  supportMode,
  updater,
}: {
  broadcastState: (state: AppUpdateState) => void;
  currentVersion: string;
  ipcMain: Pick<Electron.IpcMain, "handle">;
  log: Logger;
  markQuitting: () => void;
  supportMode: AppUpdateSupportMode;
  updater: AppUpdater;
}): void {
  const isSupported = supportMode !== "disabled";
  let state: AppUpdateState = {
    availableVersion: null,
    currentVersion,
    errorMessage: null,
    progressPercent: null,
    status: isSupported ? "idle" : "unavailable",
  };

  /** Error message and progress are reset unless the update sets them. */
  function setState(update: Partial<AppUpdateState>): void {
    state = { ...state, errorMessage: null, progressPercent: null, ...update };
    broadcastState(state);
  }

  function showError(): void {
    if (state.availableVersion === null) {
      setState({ status: "idle" });
    } else if (state.status === "downloaded") {
      setState({ errorMessage: UPDATE_ERROR_MESSAGE, progressPercent: 100 });
    } else {
      setState({ errorMessage: UPDATE_ERROR_MESSAGE, status: "error" });
    }
  }

  async function checkForUpdates(): Promise<void> {
    if (state.status !== "idle") {
      return;
    }

    setState({ status: "checking" });
    try {
      await updater.checkForUpdates();
    } catch (error) {
      log.error("Failed to check for updates.", error);
      showError();
    }
  }

  function handle<T>(channel: string, handler: () => Promise<T> | T): void {
    ipcMain.handle(channel, async (): Promise<AppIpcResponse<T>> => {
      try {
        return { data: await handler(), ok: true };
      } catch (error) {
        log.error("App updater IPC failed.", error);
        return {
          error: { code: "UPDATE_ERROR", message: UPDATE_ERROR_MESSAGE },
          ok: false,
        };
      }
    });
  }

  handle(APP_UPDATER_CHANNELS.getState, () => state);
  handle(APP_UPDATER_CHANNELS.checkForUpdates, checkForUpdates);
  handle(APP_UPDATER_CHANNELS.downloadUpdate, async () => {
    if (state.status === "available" || state.status === "error") {
      await updater.downloadUpdate();
    }
  });
  handle(APP_UPDATER_CHANNELS.installUpdate, () => {
    if (state.status !== "downloaded") {
      return;
    }

    try {
      markQuitting();
      updater.quitAndInstall(false, true);
    } catch (error) {
      showError();
      throw error;
    }
  });

  if (!isSupported) {
    return;
  }

  updater.autoDownload = false;
  updater.autoInstallOnAppQuit = false;
  updater.allowPrerelease = currentVersion.includes("-");
  updater.forceDevUpdateConfig = supportMode === "development";
  updater.logger = log;

  updater.on("update-available", ({ version }) => {
    setState({ availableVersion: version, status: "available" });
  });
  updater.on("download-progress", ({ percent }) => {
    setState({ progressPercent: Math.round(percent), status: "downloading" });
  });
  updater.on("update-downloaded", ({ version }) => {
    setState({
      availableVersion: version,
      progressPercent: 100,
      status: "downloaded",
    });
  });
  updater.on("update-not-available", () => {
    setState({ availableVersion: null, status: "idle" });
  });
  updater.on("error", (error) => {
    log.error("Auto-updater emitted an error.", error);
    showError();
  });

  setTimeout(checkForUpdates, UPDATE_CHECK_DELAY_MS);
  setInterval(checkForUpdates, UPDATE_CHECK_INTERVAL_MS);
}

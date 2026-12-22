import { existsSync } from "node:fs";
import path from "node:path";

import {
  app,
  dialog,
  globalShortcut,
  ipcMain,
  nativeImage,
  powerMonitor,
  session,
  shell,
} from "electron";
import { autoUpdater } from "electron-updater";

import { AppApplicationService } from "@/main/app/application-service";
import { createAutoBackupService } from "@/main/app/auto-backup";
import { createDataManagementActions } from "@/main/app/data-management";
import { createFatalErrorReporter } from "@/main/app/fatal-error";
import { createFocusTimerGlobalShortcutManager } from "@/main/app/global-shortcuts";
import { createDesktopLogger } from "@/main/app/logger";
import { getRuntimeIconPath } from "@/main/app/runtime-icon";
import {
  captureMarketingScreenshot,
  configureScreenshotUserDataPath,
  isScreenshotMode,
  seedMarketingScreenshotData,
} from "@/main/app/screenshot-mode";
import { configureSessionSecurity } from "@/main/app/session-security";
import { createAppTray } from "@/main/app/tray";
import {
  registerAppUpdater,
  resolveAppUpdateSupportMode,
} from "@/main/app/updater";
import { WindowCoordinator } from "@/main/app/window-coordinator";
import { applyWindowThemeMode } from "@/main/app/window-theme";
import { createFocusTimerCoordinator } from "@/main/features/focus/timer-coordinator";
import { createReminderCoordinator } from "@/main/features/reminders/coordinator";
import { registerIpcHandlers } from "@/main/infra/ipc/handlers";
import { SqliteAppRepository } from "@/main/infra/persistence/sqlite-app-repository";
import { APP_UPDATER_CHANNELS } from "@/shared/contracts/app-updater";
import { APP_IPC_CHANNELS } from "@/shared/contracts/ipc/app-channels";
import { systemClock } from "@/shared/domain/clock";
import type { AppSettings } from "@/shared/domain/settings";

configureScreenshotUserDataPath(app);

const log = createDesktopLogger(app);

let isQuitting = false;
let trayEnabled = false;
let runtime: ReturnType<typeof createRuntime> | null = null;

function markQuitting(): void {
  isQuitting = true;
}

const windows = new WindowCoordinator({
  getIsQuitting: () => isQuitting,
  getTrayEnabled: () => trayEnabled,
  quit: () => app.quit(),
});
const shortcuts = createFocusTimerGlobalShortcutManager({
  globalShortcut,
  onAction: (action) =>
    windows.dispatchFocusTimerAction({ action, source: "global-shortcut" }),
});

function createRuntime() {
  const databasePath = isScreenshotMode()
    ? process.env["ZUCCHINI_SCREENSHOT_DB_PATH"]
    : undefined;
  const repository = new SqliteAppRepository(
    databasePath ? { databasePath } : {}
  );
  const service = new AppApplicationService(repository, systemClock);
  const reminders = createReminderCoordinator({
    getTodayState: () => service.read({ type: "today.get" }),
    onOpenWindDown: () => windows.showWindDown(),
    repository,
  });
  const tray = createAppTray({
    onOpen: () => windows.showMainWindow(),
    onOpenWidget: () => windows.showFocusWidget(),
    onQuit: () => app.quit(),
    onSnooze: (settings) => reminders.snooze(settings),
  });
  const autoBackup = createAutoBackupService({
    clock: systemClock,
    log,
    repository,
    shell,
  });

  function applySettings(settings: AppSettings): void {
    trayEnabled = settings.minimizeToTray;
    if (app.isPackaged) {
      app.setLoginItemSettings({ openAtLogin: settings.launchAtLogin });
    }
    reminders.schedule(settings);
    applyWindowThemeMode(settings.themeMode);
    tray.applySettings(settings);
    windows.broadcast(
      APP_IPC_CHANNELS.focusTimerShortcutStatusChanged,
      shortcuts.register(settings)
    );
    void autoBackup.runIfDue(settings);
  }

  return { applySettings, autoBackup, reminders, repository, service, tray };
}

function cleanup(): void {
  shortcuts.unregisterAll();
  runtime?.reminders.cancel();
  runtime?.tray.destroy();
  runtime?.repository.client.close();
}

function setDockIcon(): void {
  const icon = nativeImage.createFromPath(getRuntimeIconPath());
  if (!icon.isEmpty()) {
    app.dock?.setIcon(icon);
  }
}

async function start(): Promise<void> {
  await app.whenReady();
  configureSessionSecurity(session.defaultSession, log);
  setDockIcon();

  runtime = createRuntime();
  const { applySettings, autoBackup, reminders, repository, service } = runtime;
  seedMarketingScreenshotData({ repository, service });

  const dataManagement = createDataManagementActions({
    app,
    clock: systemClock,
    dialog,
    onBeforeQuit: markQuitting,
    repository: repository.client,
    service,
    shell,
  });
  registerIpcHandlers({
    broadcastFocusSessionRecorded: (focusSession) =>
      windows.broadcast(APP_IPC_CHANNELS.focusSessionRecorded, focusSession),
    broadcastFocusTimerStateChanged: (state) =>
      windows.broadcast(APP_IPC_CHANNELS.focusTimerStateChanged, state),
    focusTimerCoordinator: createFocusTimerCoordinator(),
    getFocusTimerShortcutStatus: shortcuts.getStatus,
    onChooseBackupForRestore: dataManagement.chooseBackupForRestore,
    onClearData: dataManagement.clearData,
    onExportBackup: dataManagement.exportBackup,
    onExportCsvData: dataManagement.exportCsvData,
    onGetLatestAutoBackupRestorePreview:
      dataManagement.getLatestAutoBackupRestorePreview,
    onOpenAutoBackupFolder: autoBackup.openBackupFolder,
    onOpenDataFolder: dataManagement.openDataFolder,
    onResizeFocusWidget: (width, height) =>
      windows.resizeFocusWidget(width, height),
    onRestoreBackup: dataManagement.restoreBackup,
    onSettingsChanged: applySettings,
    onShowFocusWidget: () => windows.showFocusWidget(),
    onWindDownChanged: ({ settings }) => reminders.schedule(settings),
    service,
  });

  const mainWindow = windows.ensureMainWindow();
  if (isScreenshotMode()) {
    await captureMarketingScreenshot({ app, log, window: mainWindow });
    return;
  }

  windows.ensureFocusWidgetWindow();
  registerAppUpdater({
    broadcastState: (state) =>
      windows.broadcast(APP_UPDATER_CHANNELS.stateChanged, state),
    currentVersion: app.getVersion(),
    ipcMain,
    log,
    markQuitting,
    supportMode: resolveAppUpdateSupportMode({
      appIsPackaged: app.isPackaged,
      hasConfigFile: existsSync(
        path.join(process.resourcesPath, "app-update.yml")
      ),
      hasDevConfigFile: existsSync(
        path.join(app.getAppPath(), "dev-app-update.yml")
      ),
      platform: process.platform,
    }),
    updater: autoUpdater,
  });

  applySettings(service.read({ type: "today.get" }).settings);
}

async function startOrLogFailure(): Promise<void> {
  try {
    await start();
  } catch (error) {
    log.error("Failed to start the app.", error);
  }
}

const reportFatalError = createFatalErrorReporter({
  app,
  cleanup,
  dialog,
  log,
});
process.on("uncaughtException", (error) => {
  reportFatalError("uncaughtException", error);
});
process.on("unhandledRejection", (reason) => {
  reportFatalError("unhandledRejection", reason);
});

if (isScreenshotMode() || app.requestSingleInstanceLock()) {
  app.on("second-instance", async () => {
    await app.whenReady();
    windows.showMainWindow();
  });
  app.on("activate", () => {
    windows.showMainWindow();
  });
  app.on("before-quit", () => {
    markQuitting();
    cleanup();
  });
  app.on("window-all-closed", () => {
    if (process.platform !== "darwin" && !trayEnabled) {
      app.quit();
    }
  });
  powerMonitor.on("resume", () => {
    if (runtime) {
      const { settings } = runtime.service.read({ type: "today.get" });
      runtime.reminders.schedule(settings);
      void runtime.autoBackup.runIfDue(settings);
    }
  });
  void startOrLogFailure();
} else {
  app.quit();
}

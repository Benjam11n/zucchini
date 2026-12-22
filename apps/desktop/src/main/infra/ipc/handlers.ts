import { ipcMain } from "electron";

import type { FocusTimerCoordinator } from "@/main/features/focus/timer-coordinator";
import {
  getDesktopNotificationStatus,
  showDesktopNotification,
} from "@/main/features/reminders/notifications";
import { serializeIpcError } from "@/main/infra/ipc/errors";
import {
  validate,
  validateAppCommand,
  validateAppQuery,
} from "@/main/infra/ipc/validation";
import type { ApplicationService } from "@/main/ports/application-service";
import type {
  BackupRestorePreview,
  FocusTimerShortcutStatus,
} from "@/shared/contracts/api/desktop-api";
import { APP_IPC_CHANNELS } from "@/shared/contracts/ipc/app-channels";
import type { AppCommand } from "@/shared/contracts/ipc/app-command-registry";
import type { AppIpcResponse } from "@/shared/contracts/ipc/app-errors";
import {
  backupRestoreIdSchema,
  focusTimerCycleIdSchema,
  focusTimerInstanceIdSchema,
  focusTimerLeaseTtlSchema,
  focusWidgetSizeSchema,
  notificationBodySchema,
  notificationIconFilenameSchema,
  notificationTitleSchema,
} from "@/shared/contracts/ipc/app-schemas";
import type { FocusSession } from "@/shared/domain/focus-session";
import type { PersistedFocusTimerState } from "@/shared/domain/focus-timer";
import type { AppSettings } from "@/shared/domain/settings";
import type { TodayState } from "@/shared/read-models/today-state";

interface RegisterIpcHandlersOptions {
  broadcastFocusSessionRecorded: (session: FocusSession) => void;
  broadcastFocusTimerStateChanged: (state: PersistedFocusTimerState) => void;
  getFocusTimerShortcutStatus: () => FocusTimerShortcutStatus;
  onClearData: () => boolean;
  onChooseBackupForRestore: () => Promise<BackupRestorePreview | null>;
  onExportBackup: () => Promise<string | null>;
  onExportCsvData: () => Promise<string | null>;
  onGetLatestAutoBackupRestorePreview: () => BackupRestorePreview | null;
  onOpenAutoBackupFolder: () => Promise<string>;
  onOpenDataFolder: () => Promise<string>;
  focusTimerCoordinator: FocusTimerCoordinator;
  onResizeFocusWidget: (width: number, height: number) => void;
  onRestoreBackup: (restoreId: string) => Promise<boolean>;
  onShowFocusWidget: () => void;
  service: ApplicationService;
  onSettingsChanged: (settings: AppSettings) => void;
  onWindDownChanged: (todayState: TodayState) => void;
}

function registerHandler<TArgs extends unknown[], TResult>(
  channel: string,
  handler: (...args: TArgs) => TResult | Promise<TResult>
): void {
  ipcMain.handle(
    channel,
    async (_event, ...args: TArgs): Promise<AppIpcResponse<TResult>> => {
      try {
        return {
          data: await handler(...args),
          ok: true,
        };
      } catch (error) {
        return {
          error: serializeIpcError(error),
          ok: false,
        };
      }
    }
  );
}

export function registerIpcHandlers({
  broadcastFocusSessionRecorded,
  broadcastFocusTimerStateChanged,
  focusTimerCoordinator,
  getFocusTimerShortcutStatus,
  onClearData,
  onChooseBackupForRestore,
  onExportBackup,
  onExportCsvData,
  onGetLatestAutoBackupRestorePreview,
  onOpenAutoBackupFolder,
  onOpenDataFolder,
  onResizeFocusWidget,
  onRestoreBackup,
  onShowFocusWidget,
  service,
  onSettingsChanged,
  onWindDownChanged,
}: RegisterIpcHandlersOptions): void {
  function runCommand(command: AppCommand) {
    const result = service.execute(command);

    if (command.type === "focusSession.record") {
      broadcastFocusSessionRecorded(result as FocusSession);
    } else if (command.type === "focusTimer.saveState") {
      broadcastFocusTimerStateChanged(result as PersistedFocusTimerState);
    } else if (command.type === "settings.update") {
      onSettingsChanged(result as AppSettings);
    } else if (command.type.startsWith("windDown.")) {
      onWindDownChanged(result as TodayState);
    }

    return result;
  }

  registerHandler(APP_IPC_CHANNELS.command, (command: unknown) =>
    runCommand(validateAppCommand(command))
  );
  registerHandler(APP_IPC_CHANNELS.query, (query: unknown) =>
    service.read(validateAppQuery(query))
  );

  registerHandler(APP_IPC_CHANNELS.getDesktopNotificationStatus, () =>
    getDesktopNotificationStatus()
  );
  registerHandler(APP_IPC_CHANNELS.getFocusTimerShortcutStatus, () =>
    getFocusTimerShortcutStatus()
  );
  registerHandler(
    APP_IPC_CHANNELS.claimFocusTimerCycleCompletion,
    (cycleId: unknown) =>
      focusTimerCoordinator.claimCycleCompletion(
        validate("focus timer cycle id", focusTimerCycleIdSchema, cycleId)
      )
  );
  registerHandler(
    APP_IPC_CHANNELS.claimFocusTimerLeadership,
    (instanceId: unknown, ttlMs: unknown) =>
      focusTimerCoordinator.claimLeadership(
        validate(
          "focus timer instance id",
          focusTimerInstanceIdSchema,
          instanceId
        ),
        validate("focus timer leadership ttl", focusTimerLeaseTtlSchema, ttlMs)
      )
  );
  registerHandler(
    APP_IPC_CHANNELS.releaseFocusTimerLeadership,
    (instanceId: unknown) =>
      focusTimerCoordinator.releaseLeadership(
        validate(
          "focus timer instance id",
          focusTimerInstanceIdSchema,
          instanceId
        )
      )
  );
  registerHandler(
    APP_IPC_CHANNELS.resizeFocusWidget,
    (width: unknown, height: unknown) =>
      onResizeFocusWidget(
        validate("focus widget size", focusWidgetSizeSchema, width),
        validate("focus widget size", focusWidgetSizeSchema, height)
      )
  );
  registerHandler(APP_IPC_CHANNELS.showFocusWidget, () => onShowFocusWidget());
  registerHandler(APP_IPC_CHANNELS.clearData, () => onClearData());
  registerHandler(APP_IPC_CHANNELS.chooseBackupForRestore, () =>
    onChooseBackupForRestore()
  );
  registerHandler(APP_IPC_CHANNELS.getLatestAutoBackupRestorePreview, () =>
    onGetLatestAutoBackupRestorePreview()
  );
  registerHandler(APP_IPC_CHANNELS.openAutoBackupFolder, () =>
    onOpenAutoBackupFolder()
  );
  registerHandler(APP_IPC_CHANNELS.openDataFolder, () => onOpenDataFolder());
  registerHandler(APP_IPC_CHANNELS.exportBackup, () => onExportBackup());
  registerHandler(APP_IPC_CHANNELS.exportCsvData, () => onExportCsvData());
  registerHandler(APP_IPC_CHANNELS.restoreBackup, (restoreId: unknown) =>
    onRestoreBackup(
      validate("backup restore id", backupRestoreIdSchema, restoreId)
    )
  );
  registerHandler(
    APP_IPC_CHANNELS.showNotification,
    (title: unknown, body: unknown, iconFilename?: unknown) =>
      showDesktopNotification(
        validate("notification title", notificationTitleSchema, title),
        validate("notification body", notificationBodySchema, body),
        validate(
          "notification icon filename",
          notificationIconFilenameSchema,
          iconFilename
        )
      )
  );
}

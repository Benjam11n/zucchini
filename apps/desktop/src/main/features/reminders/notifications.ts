import path from "node:path";

import { app, nativeImage, Notification } from "electron";

import type { DesktopNotificationStatus } from "@/shared/contracts/api/desktop-api";

const UNKNOWN_STATUS: DesktopNotificationStatus = {
  availability: "unknown",
  reason: "platform-error",
};

const BLOCKED_REASONS = new Map<string, DesktopNotificationStatus["reason"]>([
  ["DO_NOT_DISTURB", "do-not-disturb"],
  ["QUNS_APP", "other-app-active"],
  ["QUNS_BUSY", "app-busy"],
  ["QUNS_NOT_PRESENT", "session-locked"],
  ["QUNS_PRESENTATION_MODE", "presentation-mode"],
  ["QUNS_QUIET_TIME", "quiet-time"],
  ["QUNS_RUNNING_D3D_FULL_SCREEN", "full-screen-app"],
  ["SESSION_SCREEN_IS_LOCKED", "session-locked"],
]);

let hasWarnedAboutStateReader = false;

function resolveMascotAssetPath(filename: string): string {
  const assetBaseDir = app.isPackaged
    ? ["dist", "mascot"]
    : ["public", "mascot"];

  return path.join(app.getAppPath(), ...assetBaseDir, filename);
}

export function showDesktopNotification(
  title: string,
  body: string,
  iconFilename?: string,
  onClick?: () => void
): void {
  if (!Notification.isSupported()) {
    return;
  }

  try {
    const notification = new Notification({
      body,
      title,
      ...(iconFilename
        ? {
            icon: nativeImage.createFromPath(
              resolveMascotAssetPath(iconFilename)
            ),
          }
        : {}),
    });

    if (onClick) {
      notification.on("click", onClick);
    }

    notification.show();
  } catch {
    // Ignore notification failures so reminder flows keep running.
  }
}

async function readNotificationState(): Promise<string> {
  const { getNotificationState } =
    process.platform === "darwin"
      ? await import("macos-notification-state")
      : await import("windows-notification-state");
  return getNotificationState();
}

export async function getDesktopNotificationStatus(): Promise<DesktopNotificationStatus> {
  if (
    !Notification.isSupported() ||
    (process.platform !== "darwin" && process.platform !== "win32")
  ) {
    return { availability: "unsupported", reason: "unsupported-platform" };
  }

  try {
    const state = await readNotificationState();
    if (
      state === "SESSION_ON_CONSOLE_KEY" ||
      state === "QUNS_ACCEPTS_NOTIFICATIONS"
    ) {
      return { availability: "available", reason: null };
    }

    const reason = BLOCKED_REASONS.get(state);
    return reason ? { availability: "blocked", reason } : UNKNOWN_STATUS;
  } catch (error) {
    if (!hasWarnedAboutStateReader) {
      hasWarnedAboutStateReader = true;
      console.warn(
        "[reminders] Cannot read the system notification state. Run `pnpm --dir apps/desktop rebuild:native` if the native modules are missing.",
        error
      );
    }
    return UNKNOWN_STATUS;
  }
}

export function showIncompleteReminder(): void {
  showDesktopNotification(
    "Zucchini reminder",
    "You still have habits closing today.",
    "mascot-reminder.png"
  );
}

export function showCatchUpReminder(): void {
  showDesktopNotification(
    "Catch-up reminder",
    "Zucchini was closed at your reminder time. You still have habits closing today.",
    "mascot-reminder.png"
  );
}

export function showMidnightWarning(): void {
  showDesktopNotification(
    "One hour left",
    "You have 1 hour left to finish habits closing today.",
    "mascot-sleepy.png"
  );
}

export function showMissedReminderWarning(): void {
  showDesktopNotification(
    "Last reminder missed",
    "You missed today's scheduled reminder. You still have habits closing today, and there is only one hour left.",
    "mascot-sleepy.png"
  );
}

export function showSnoozedReminder(minutes: number): void {
  showDesktopNotification(
    "Snooze finished",
    `Your ${minutes}-minute Zucchini snooze has ended. You still have habits closing today.`,
    "mascot-reminder.png"
  );
}

export function showWindDownReminder(onClick: () => void): void {
  showDesktopNotification(
    "Start wind down",
    "Your wind down routine is ready.",
    "mascot-sleepy.png",
    onClick
  );
}

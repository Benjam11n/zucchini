import { Bell } from "lucide-react";
import { useEffect, useState } from "react";

import { SettingsCardHeader } from "@/renderer/features/settings/components/settings-card-header/settings-card-header";
import type { SettingsCardProps } from "@/renderer/features/settings/settings.types";
import { Card, CardContent } from "@/renderer/shared/components/ui/card";
import { Input } from "@/renderer/shared/components/ui/input";
import { Separator } from "@/renderer/shared/components/ui/separator";
import { SettingsRow } from "@/renderer/shared/components/ui/settings-row";
import { Switch } from "@/renderer/shared/components/ui/switch";
import { APP_CONFIG } from "@/shared/config/app-config";
import type { DesktopNotificationStatus } from "@/shared/contracts/api/desktop-api";

const BLOCKED_REASONS: Partial<
  Record<NonNullable<DesktopNotificationStatus["reason"]>, string>
> = {
  "app-busy": "because Windows marked this session as busy",
  "do-not-disturb": "by Do Not Disturb",
  "full-screen-app": "while a full-screen app is active",
  "other-app-active": "by another active app",
  "presentation-mode": "while presentation mode is active",
  "quiet-time": "by Windows quiet time",
  "session-locked": "because your session is locked",
};

function NotificationWarning({
  status: { availability, reason },
}: {
  status: DesktopNotificationStatus;
}) {
  if (availability === "available") {
    return null;
  }

  if (availability === "blocked") {
    return (
      <p className="rounded-md border border-destructive/25 bg-destructive/8 px-4 py-3 text-sm text-destructive">
        Desktop notifications are currently blocked{" "}
        {(reason && BLOCKED_REASONS[reason]) ??
          "by your system or current session"}
        .
      </p>
    );
  }

  return (
    <p className="rounded-md border border-border/60 bg-muted/25 px-4 py-3 text-sm text-muted-foreground">
      {availability === "unsupported"
        ? "Zucchini cannot verify desktop notification delivery on this platform."
        : "Zucchini cannot verify desktop notification delivery right now. Reminders may still be blocked in your system settings."}
    </p>
  );
}

function useNotificationStatus(): DesktopNotificationStatus | null {
  const [status, setStatus] = useState<DesktopNotificationStatus | null>(null);

  useEffect(() => {
    const refresh = async () => {
      setStatus(await window.desktop.getDesktopNotificationStatus());
    };

    void refresh();
    window.addEventListener("focus", refresh);
    return () => window.removeEventListener("focus", refresh);
  }, []);

  return status;
}

export function ReminderSettingsCard({
  fieldErrors,
  onChange,
  settings,
}: SettingsCardProps) {
  const notificationStatus = useNotificationStatus();
  const { max, min } = APP_CONFIG.reminders.snoozeRange;

  return (
    <Card>
      <SettingsCardHeader
        description="Configure daily reminders."
        icon={Bell}
        title="Reminders"
      />
      <CardContent className="grid gap-1">
        <SettingsRow
          description="Receive daily notifications for incomplete habits."
          htmlFor="reminder-enabled"
          label="Enable reminder"
        >
          <Switch
            checked={settings.reminderEnabled}
            id="reminder-enabled"
            onCheckedChange={(reminderEnabled) =>
              onChange({ ...settings, reminderEnabled })
            }
          />
        </SettingsRow>

        {settings.reminderEnabled && notificationStatus ? (
          <NotificationWarning status={notificationStatus} />
        ) : null}

        <SettingsRow
          description="When should we remind you?"
          error={fieldErrors.reminderTime}
          htmlFor="reminder-time"
          label="Time"
        >
          <Input
            aria-invalid={Boolean(fieldErrors.reminderTime)}
            id="reminder-time"
            onChange={(event) =>
              onChange({ ...settings, reminderTime: event.currentTarget.value })
            }
            type="time"
            value={settings.reminderTime}
          />
        </SettingsRow>

        <Separator className="my-2" />

        <div className="grid gap-1 px-3 text-sm">
          <p className="font-medium">Background reminders</p>
          <p className="text-muted-foreground">
            Only turn these on if you want reminders to keep working after you
            close the window.
          </p>
        </div>

        <SettingsRow
          description="Start Zucchini automatically when you sign in."
          htmlFor="launch-at-login"
          label="Launch at login"
        >
          <Switch
            checked={settings.launchAtLogin}
            id="launch-at-login"
            onCheckedChange={(launchAtLogin) =>
              onChange({ ...settings, launchAtLogin })
            }
          />
        </SettingsRow>

        <SettingsRow
          description="Closing the window keeps Zucchini alive for reminders."
          htmlFor="minimize-to-tray"
          label="Keep running in tray"
        >
          <Switch
            checked={settings.minimizeToTray}
            id="minimize-to-tray"
            onCheckedChange={(minimizeToTray) =>
              onChange({ ...settings, minimizeToTray })
            }
          />
        </SettingsRow>

        <SettingsRow
          description="How many minutes tray snooze waits before reminding again."
          error={fieldErrors.reminderSnoozeMinutes}
          htmlFor="reminder-snooze"
          label="Snooze length"
        >
          <Input
            aria-invalid={Boolean(fieldErrors.reminderSnoozeMinutes)}
            className="w-20 text-center"
            id="reminder-snooze"
            max={max}
            min={min}
            onChange={(event) =>
              onChange({
                ...settings,
                reminderSnoozeMinutes: Number(event.currentTarget.value),
              })
            }
            type="number"
            value={settings.reminderSnoozeMinutes || ""}
          />
        </SettingsRow>
      </CardContent>
    </Card>
  );
}

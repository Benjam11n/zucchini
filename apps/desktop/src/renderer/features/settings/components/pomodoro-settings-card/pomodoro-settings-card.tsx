import { TimerReset } from "lucide-react";
import { useEffect, useState } from "react";

import { SettingsCardHeader } from "@/renderer/features/settings/components/settings-card-header/settings-card-header";
import type { SettingsCardProps } from "@/renderer/features/settings/settings.types";
import { PomodoroSettingsFields } from "@/renderer/shared/components/app/pomodoro-settings/pomodoro-settings-fields/pomodoro-settings-fields";
import { Card, CardContent } from "@/renderer/shared/components/ui/card";
import type { FocusTimerShortcutStatus } from "@/shared/contracts/api/desktop-api";

export function PomodoroSettingsCard({
  fieldErrors,
  onChange,
  settings,
}: SettingsCardProps) {
  const [shortcutStatus, setShortcutStatus] =
    useState<FocusTimerShortcutStatus | null>(null);

  useEffect(() => {
    const load = async () => {
      setShortcutStatus(await window.desktop.getFocusTimerShortcutStatus());
    };

    void load();
    return window.desktop.onFocusTimerShortcutStatusChanged(setShortcutStatus);
  }, []);

  const shortcutWarnings = Object.values(shortcutStatus ?? {}).filter(
    (registration) => registration.errorMessage
  );

  return (
    <Card>
      <SettingsCardHeader
        description="Adjust timer lengths and review global keyboard shortcuts."
        icon={TimerReset}
        title="Pomodoro"
      />
      <CardContent>
        {shortcutWarnings.map((registration) => (
          <p
            key={registration.accelerator}
            className="mb-3 text-sm text-amber-700 dark:text-amber-300"
          >
            {registration.errorMessage}
            {registration.activeAccelerator
              ? ` Still active: ${registration.activeAccelerator}.`
              : ""}
          </p>
        ))}
        <PomodoroSettingsFields
          fieldErrors={fieldErrors}
          idPrefix="settings-pomodoro"
          onChange={onChange}
          settings={settings}
        />
      </CardContent>
    </Card>
  );
}

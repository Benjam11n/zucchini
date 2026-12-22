import { Button } from "@/renderer/shared/components/ui/button";
import { DurationInput } from "@/renderer/shared/components/ui/duration-input";
import { Input } from "@/renderer/shared/components/ui/input";
import { SettingsRow } from "@/renderer/shared/components/ui/settings-row";
import { APP_CONFIG } from "@/shared/config/app-config";
import { createDefaultFocusTimerShortcutSettings } from "@/shared/domain/settings";
import type { AppSettings } from "@/shared/domain/settings";

const DURATION_FIELDS = [
  {
    description: "Default duration for each focus session in the set.",
    inputLabel: "Default focus",
    key: "focusDefaultDurationSeconds",
    label: "Focus duration",
  },
  {
    description: "Duration for the standard break between focus sessions.",
    inputLabel: "Short break",
    key: "focusShortBreakSeconds",
    label: "Short break",
  },
  {
    description: "Duration for the recovery break after a full pomodoro set.",
    inputLabel: "Long break",
    key: "focusLongBreakSeconds",
    label: "Long break",
  },
] as const;

const SHORTCUT_FIELDS = [
  {
    description:
      "Uses standard system modifiers only. Globe/Fn is not supported.",
    key: "toggleFocusTimerShortcut",
    label: "Global start/pause/resume shortcut",
  },
  {
    description: `Enter an accelerator like ${createDefaultFocusTimerShortcutSettings().resetFocusTimerShortcut}.`,
    key: "resetFocusTimerShortcut",
    label: "Global reset shortcut",
  },
] as const;

interface PomodoroSettingsFieldsProps {
  fieldErrors: Partial<Record<keyof AppSettings, string>>;
  idPrefix: string;
  onChange: (settings: AppSettings) => void;
  settings: AppSettings;
}

export function PomodoroSettingsFields({
  fieldErrors,
  idPrefix,
  onChange,
  settings,
}: PomodoroSettingsFieldsProps) {
  const { max: maxCycles, min: minCycles } = APP_CONFIG.focus.cyclesRange;

  return (
    <div className="grid gap-1">
      {DURATION_FIELDS.map(({ description, inputLabel, key, label }) => (
        <SettingsRow
          description={description}
          error={fieldErrors[key]}
          htmlFor={`${idPrefix}-${key}`}
          key={key}
          label={label}
        >
          <DurationInput
            id={`${idPrefix}-${key}`}
            inputClassName="h-8 w-16 rounded-lg border border-input bg-transparent text-sm transition-colors focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
            label={inputLabel}
            onCommit={(seconds) => onChange({ ...settings, [key]: seconds })}
            valueSeconds={settings[key]}
          />
        </SettingsRow>
      ))}

      <SettingsRow
        description="Completed focus sessions before switching to a long break."
        error={fieldErrors.focusCyclesBeforeLongBreak}
        htmlFor={`${idPrefix}-cycles`}
        label="Long break after"
      >
        <Input
          aria-invalid={Boolean(fieldErrors.focusCyclesBeforeLongBreak)}
          className="w-20 text-center"
          id={`${idPrefix}-cycles`}
          max={maxCycles}
          min={minCycles}
          onChange={(event) =>
            onChange({
              ...settings,
              focusCyclesBeforeLongBreak: Number(event.currentTarget.value),
            })
          }
          type="number"
          value={settings.focusCyclesBeforeLongBreak || ""}
        />
      </SettingsRow>

      {SHORTCUT_FIELDS.map(({ description, key, label }) => (
        <SettingsRow
          description={description}
          error={fieldErrors[key]}
          htmlFor={`${idPrefix}-${key}`}
          key={key}
          label={label}
        >
          <Input
            aria-invalid={Boolean(fieldErrors[key])}
            id={`${idPrefix}-${key}`}
            onChange={(event) =>
              onChange({ ...settings, [key]: event.currentTarget.value })
            }
            value={settings[key]}
          />
          <Button
            onClick={() =>
              onChange({
                ...settings,
                [key]: createDefaultFocusTimerShortcutSettings()[key],
              })
            }
            size="sm"
            type="button"
            variant="ghost"
          >
            Reset
          </Button>
        </SettingsRow>
      ))}
    </div>
  );
}

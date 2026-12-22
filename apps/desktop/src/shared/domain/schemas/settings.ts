import { z } from "zod";

import { APP_CONFIG } from "@/shared/config/app-config";
import { FOCUS_TIMER_SHORTCUT_REFERENCE } from "@/shared/domain/keyboard-shortcuts";
import { isoTimestampSchema } from "@/shared/domain/schemas/date";
import { habitCategoryPreferencesSchema } from "@/shared/domain/schemas/habit";
import { normalizeGlobalShortcutAccelerator } from "@/shared/domain/settings";

const { focus, reminders } = APP_CONFIG;

// These messages are shown in the settings form, so type errors use them too.
function wholeNumberInRange(
  { max, min }: { max: number; min: number },
  error: string
) {
  return z.number({ error }).int({ error }).min(min, { error }).max(max, {
    error,
  });
}

function timeOfDay(error: string) {
  return z.string().regex(/^(?:[01]\d|2[0-3]):[0-5]\d$/u, { error });
}

const globalShortcutSchema = z
  .string()
  .trim()
  .max(100)
  .refine((value) => normalizeGlobalShortcutAccelerator(value) !== null, {
    message: `Global shortcuts must use a supported accelerator like ${FOCUS_TIMER_SHORTCUT_REFERENCE.toggle}.`,
  });

export const appSettingsSchema = z
  .strictObject({
    autoBackupCadence: z.enum(["off", "daily", "weekly"]),
    autoBackupLastRunAt: isoTimestampSchema.nullable(),
    categoryPreferences: habitCategoryPreferencesSchema,
    focusCyclesBeforeLongBreak: wholeNumberInRange(
      focus.cyclesRange,
      "Cycles before a long break must be between 1 and 12."
    ),
    focusDefaultDurationSeconds: wholeNumberInRange(
      focus.durationRanges.focusSeconds,
      "Focus duration must be between 1 second and 60 minutes."
    ),
    focusLongBreakSeconds: wholeNumberInRange(
      focus.durationRanges.breakSeconds,
      "Long break duration must be between 1 second and 60 minutes."
    ),
    focusShortBreakSeconds: wholeNumberInRange(
      focus.durationRanges.breakSeconds,
      "Short break duration must be between 1 second and 60 minutes."
    ),
    launchAtLogin: z.boolean(),
    minimizeToTray: z.boolean(),
    reminderEnabled: z.boolean(),
    reminderSnoozeMinutes: wholeNumberInRange(
      reminders.snoozeRange,
      "Reminder snooze minutes must be between 1 and 240."
    ),
    reminderTime: timeOfDay("Reminder time must use HH:MM 24-hour format."),
    resetFocusTimerShortcut: globalShortcutSchema,
    themeMode: z.enum(["system", "light", "dark"]),
    toggleFocusTimerShortcut: globalShortcutSchema,
    windDownTime: timeOfDay("Wind down time must use HH:MM 24-hour format."),
  })
  .superRefine((settings, context) => {
    if (settings.focusLongBreakSeconds < settings.focusShortBreakSeconds) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        message:
          "Long break duration must be greater than or equal to short break duration.",
        path: ["focusLongBreakSeconds"],
      });
    }

    if (
      normalizeGlobalShortcutAccelerator(settings.toggleFocusTimerShortcut) ===
      normalizeGlobalShortcutAccelerator(settings.resetFocusTimerShortcut)
    ) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        message:
          "Global start/pause/resume shortcut must be different from the reset shortcut.",
        path: ["toggleFocusTimerShortcut"],
      });
      context.addIssue({
        code: z.ZodIssueCode.custom,
        message:
          "Global reset shortcut must be different from the start/pause/resume shortcut.",
        path: ["resetFocusTimerShortcut"],
      });
    }
  });

import { APP_CONFIG } from "@/shared/config/app-config";
import type { HabitCategory } from "@/shared/domain/habit";
import { FOCUS_TIMER_SHORTCUT_DEFAULTS } from "@/shared/domain/keyboard-shortcuts";

export type ThemeMode = "system" | "light" | "dark";
export type AutoBackupCadence = "off" | "daily" | "weekly";
export interface PomodoroTimerSettings {
  focusDefaultDurationSeconds: number;
  focusCyclesBeforeLongBreak: number;
  focusLongBreakSeconds: number;
  focusShortBreakSeconds: number;
}

export const HABIT_CATEGORY_ICON_VALUES = [
  "utensils",
  "apple",
  "zap",
  "brain",
  "dumbbell",
  "heartPulse",
  "book",
  "code",
  "music",
  "palette",
  "camera",
  "penTool",
  "moon",
  "coffee",
  "droplet",
  "flame",
  "leaf",
  "wallet",
  "gamepad",
  "briefcase",
  "heart",
  "sun",
] as const;

export type HabitCategoryIcon = (typeof HABIT_CATEGORY_ICON_VALUES)[number];

export type HabitCategoryPreferences = Record<
  HabitCategory,
  { color: string; icon: HabitCategoryIcon; label: string }
>;

const GLOBAL_SHORTCUT_MODIFIERS = new Set([
  "alt",
  "cmd",
  "cmdorctrl",
  "command",
  "commandorcontrol",
  "control",
  "ctrl",
  "meta",
  "option",
  "shift",
  "super",
]);
const GLOBAL_SHORTCUT_KEYS = new Set([
  "backspace",
  "delete",
  "down",
  "end",
  "enter",
  "esc",
  "escape",
  "home",
  "insert",
  "left",
  "pagedown",
  "pageup",
  "return",
  "right",
  "space",
  "tab",
  "up",
]);

export interface AppSettings extends PomodoroTimerSettings {
  autoBackupCadence: AutoBackupCadence;
  autoBackupLastRunAt: string | null;
  categoryPreferences: HabitCategoryPreferences;
  launchAtLogin: boolean;
  minimizeToTray: boolean;
  reminderEnabled: boolean;
  reminderSnoozeMinutes: number;
  reminderTime: string;
  resetFocusTimerShortcut: string;
  themeMode: ThemeMode;
  toggleFocusTimerShortcut: string;
  windDownTime: string;
}

/** Works in the main process and in the renderer, which has no `process`. */
function isMac(): boolean {
  return typeof process === "undefined"
    ? navigator.platform.toLowerCase().includes("mac")
    : process.platform === "darwin";
}

export function createDefaultFocusTimerShortcutSettings(
  useMacDefaults = isMac()
): Pick<AppSettings, "resetFocusTimerShortcut" | "toggleFocusTimerShortcut"> {
  const { reset, toggle } =
    FOCUS_TIMER_SHORTCUT_DEFAULTS[useMacDefaults ? "darwin" : "other"];
  return { resetFocusTimerShortcut: reset, toggleFocusTimerShortcut: toggle };
}

export function createDefaultPomodoroTimerSettings(): PomodoroTimerSettings {
  return {
    focusCyclesBeforeLongBreak: APP_CONFIG.focus.defaultCyclesBeforeLongBreak,
    focusDefaultDurationSeconds: APP_CONFIG.focus.defaultDurations.focusSeconds,
    focusLongBreakSeconds: APP_CONFIG.focus.defaultDurations.longBreakSeconds,
    focusShortBreakSeconds: APP_CONFIG.focus.defaultDurations.shortBreakSeconds,
  };
}

export function createDefaultHabitCategoryPreferences(): HabitCategoryPreferences {
  return {
    fitness: { color: "#FF2D55", icon: "dumbbell", label: "Fitness" },
    nutrition: { color: "#78C500", icon: "utensils", label: "Nutrition" },
    productivity: { color: "#04C7DD", icon: "zap", label: "Productivity" },
  };
}

export function createDefaultAppSettings(): AppSettings {
  return {
    ...createDefaultPomodoroTimerSettings(),
    ...createDefaultFocusTimerShortcutSettings(),
    autoBackupCadence: "off",
    autoBackupLastRunAt: null,
    categoryPreferences: createDefaultHabitCategoryPreferences(),
    launchAtLogin: false,
    minimizeToTray: false,
    reminderEnabled: true,
    reminderSnoozeMinutes: APP_CONFIG.reminders.defaultSnoozeMinutes,
    reminderTime: APP_CONFIG.reminders.defaultTime,
    themeMode: "system",
    windDownTime: APP_CONFIG.windDown.defaultTime,
  };
}

/** Returns a comparable form, or null when the accelerator is unsupported. */
export function normalizeGlobalShortcutAccelerator(
  value: string
): string | null {
  const tokens = value
    .toLowerCase()
    .split("+")
    .map((token) => token.trim())
    .filter(Boolean);
  const modifiers = tokens.filter((token) =>
    GLOBAL_SHORTCUT_MODIFIERS.has(token)
  );
  const keys = tokens.filter((token) => !GLOBAL_SHORTCUT_MODIFIERS.has(token));
  const [key] = keys;

  if (
    !key ||
    keys.length > 1 ||
    modifiers.length === 0 ||
    !(
      GLOBAL_SHORTCUT_KEYS.has(key) ||
      /^(?:[a-z0-9]|f(?:[1-9]|1\d|2[0-4]))$/u.test(key)
    )
  ) {
    return null;
  }

  return [...[...new Set(modifiers)].toSorted(), key].join("+");
}

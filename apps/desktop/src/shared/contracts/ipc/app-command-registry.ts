import type { z, ZodType } from "zod";

import type { FocusSession } from "@/shared/domain/focus-session";
import type { PersistedFocusTimerState } from "@/shared/domain/focus-timer";
import { createFocusSessionInputSchema } from "@/shared/domain/schemas/focus-session";
import { persistedFocusTimerStateSchema } from "@/shared/domain/schemas/focus-timer";
import { appSettingsSchema } from "@/shared/domain/schemas/settings";
import type { AppSettings } from "@/shared/domain/settings";
import type { HabitStatusPatch } from "@/shared/read-models/habit-status-patch";
import type { TodayState } from "@/shared/read-models/today-state";

import {
  createHabitPayloadSchema,
  createWindDownActionPayloadSchema,
  focusQuotaGoalIdPayloadSchema,
  focusQuotaGoalUpsertPayloadSchema,
  habitIdPayloadSchema,
  renameHabitPayloadSchema,
  renameWindDownActionPayloadSchema,
  reorderHabitPayloadSchema,
  setDayStatusPayloadSchema,
  toggleCarryoverPayloadSchema,
  updateHabitCategoryPayloadSchema,
  updateHabitFrequencyPayloadSchema,
  updateHabitTargetCountPayloadSchema,
  updateHabitWeekdaysPayloadSchema,
  windDownActionIdPayloadSchema,
} from "./app-schemas";

export const appCommandSchemas = {
  "focusQuotaGoal.archive": focusQuotaGoalIdPayloadSchema,
  "focusQuotaGoal.unarchive": focusQuotaGoalIdPayloadSchema,
  "focusQuotaGoal.upsert": focusQuotaGoalUpsertPayloadSchema,
  "focusSession.record": createFocusSessionInputSchema,
  "focusTimer.saveState": persistedFocusTimerStateSchema,
  "habit.archive": habitIdPayloadSchema,
  "habit.create": createHabitPayloadSchema,
  "habit.decrementProgress": habitIdPayloadSchema,
  "habit.incrementProgress": habitIdPayloadSchema,
  "habit.pause": habitIdPayloadSchema,
  "habit.rename": renameHabitPayloadSchema,
  "habit.reorder": reorderHabitPayloadSchema,
  "habit.resume": habitIdPayloadSchema,
  "habit.toggle": habitIdPayloadSchema,
  "habit.unarchive": habitIdPayloadSchema,
  "habit.updateCategory": updateHabitCategoryPayloadSchema,
  "habit.updateFrequency": updateHabitFrequencyPayloadSchema,
  "habit.updateTargetCount": updateHabitTargetCountPayloadSchema,
  "habit.updateWeekdays": updateHabitWeekdaysPayloadSchema,
  "settings.update": appSettingsSchema,
  "today.setDayStatus": setDayStatusPayloadSchema,
  "today.toggleCarryover": toggleCarryoverPayloadSchema,
  "windDown.createAction": createWindDownActionPayloadSchema,
  "windDown.deleteAction": windDownActionIdPayloadSchema,
  "windDown.renameAction": renameWindDownActionPayloadSchema,
  "windDown.toggleAction": windDownActionIdPayloadSchema,
} satisfies Record<string, ZodType>;

/** Every command that is not listed here returns the new `TodayState`. */
interface OtherResults {
  "focusSession.record": FocusSession;
  "focusTimer.saveState": PersistedFocusTimerState;
  "habit.decrementProgress": HabitStatusPatch;
  "habit.incrementProgress": HabitStatusPatch;
  "habit.toggle": HabitStatusPatch;
  "settings.update": AppSettings;
}

type AppCommandType = keyof typeof appCommandSchemas;

export type AppCommand = {
  [T in AppCommandType]: {
    payload: z.infer<(typeof appCommandSchemas)[T]>;
    type: T;
  };
}[AppCommandType];

export type HabitStatusCommand = Extract<
  AppCommand,
  {
    type:
      | "habit.decrementProgress"
      | "habit.incrementProgress"
      | "habit.toggle";
  }
>;

/** The commands that change what the Today page shows. */
export type TodayCommand =
  | Exclude<AppCommand, { type: keyof OtherResults }>
  | HabitStatusCommand;

/** Resolves to false after a failure, which the user has then already seen. */
export type RunTodayCommand = (command: TodayCommand) => Promise<boolean>;

export type ResultForAppCommandType<T extends AppCommandType> =
  T extends keyof OtherResults ? OtherResults[T] : TodayState;

export type ResultForAppCommand<C extends AppCommand> = ResultForAppCommandType<
  C["type"]
>;

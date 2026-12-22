import * as notifications from "@/main/features/reminders/notifications";
import { ReminderScheduler } from "@/main/features/reminders/reminder-scheduler";
import { WindDownReminderScheduler } from "@/main/features/reminders/wind-down-scheduler";
import type { SqliteAppRepository } from "@/main/infra/persistence/sqlite-app-repository";
import type { AppSettings } from "@/shared/domain/settings";
import type { TodayState } from "@/shared/read-models/today-state";

export type ReminderCoordinator = ReturnType<typeof createReminderCoordinator>;

export function createReminderCoordinator({
  getTodayState,
  notifier = notifications,
  onOpenWindDown,
  repository,
}: {
  getTodayState: () => TodayState;
  notifier?: Pick<
    typeof notifications,
    | "showCatchUpReminder"
    | "showIncompleteReminder"
    | "showMidnightWarning"
    | "showMissedReminderWarning"
    | "showSnoozedReminder"
    | "showWindDownReminder"
  >;
  onOpenWindDown: () => void;
  repository: SqliteAppRepository;
}) {
  const habitReminders = new ReminderScheduler({
    getTodayState,
    loadState: () => repository.reminderRuntimeState.getState(),
    notifier,
    saveState: (state) => repository.reminderRuntimeState.saveState(state),
  });
  const windDownReminders = new WindDownReminderScheduler({
    getTodayState,
    loadState: () => repository.windDownRuntimeState.getState(),
    notifier,
    onOpenWindDown,
    saveState: (state) => repository.windDownRuntimeState.saveState(state),
  });

  return {
    cancel(): void {
      habitReminders.cancel();
      windDownReminders.cancel();
    },
    schedule(settings: AppSettings): void {
      habitReminders.schedule(settings);
      windDownReminders.schedule(settings);
    },
    snooze: (settings: AppSettings) => habitReminders.snooze(settings),
  };
}

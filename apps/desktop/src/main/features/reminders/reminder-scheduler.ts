import type * as notifications from "@/main/features/reminders/notifications";
import { addMsIso, msUntil } from "@/shared/domain/date-time";
import { isLastDayOfHabitPeriod } from "@/shared/domain/habit-period";
import type { ReminderRuntimeState } from "@/shared/domain/reminder-runtime-state";
import type { AppSettings } from "@/shared/domain/settings";
import type { TodayState } from "@/shared/read-models/today-state";

import { isPastTimeToday, scheduleDaily, wasSentToday } from "./reminder-time";

const MIDNIGHT_WARNING_TIME = "23:00";

interface ReminderSchedulerOptions {
  getTodayState: () => TodayState;
  loadState: () => ReminderRuntimeState;
  notifier: Pick<
    typeof notifications,
    | "showCatchUpReminder"
    | "showIncompleteReminder"
    | "showMidnightWarning"
    | "showMissedReminderWarning"
    | "showSnoozedReminder"
  >;
  saveState: (state: ReminderRuntimeState) => void;
}

export class ReminderScheduler {
  private cancelMidnightWarning: (() => void) | undefined;
  private cancelReminder: (() => void) | undefined;
  private readonly options: ReminderSchedulerOptions;
  private snoozeTimeout: ReturnType<typeof setTimeout> | undefined;

  constructor(options: ReminderSchedulerOptions) {
    this.options = options;
  }

  schedule(settings: AppSettings): void {
    this.cancel();
    this.runCatchUpChecks(settings);
    // The late warning is sent even when the user's own reminder is off.
    this.cancelMidnightWarning = scheduleDaily(MIDNIGHT_WARNING_TIME, () =>
      this.maybeDeliverMidnightWarning()
    );
    if (settings.reminderEnabled) {
      this.cancelReminder = scheduleDaily(settings.reminderTime, () =>
        this.maybeDeliverReminder(this.options.notifier.showIncompleteReminder)
      );
      this.scheduleSnoozedReminder(settings);
    } else {
      this.clearSnooze();
    }
  }

  cancel(): void {
    this.cancelReminder?.();
    this.cancelMidnightWarning?.();
    clearTimeout(this.snoozeTimeout);
  }

  snooze(settings: AppSettings): boolean {
    if (!settings.reminderEnabled || !this.hasIncompleteHabits()) {
      return false;
    }

    this.updateState({
      snoozedUntil: addMsIso(
        new Date(),
        settings.reminderSnoozeMinutes * 60_000
      ),
    });
    this.scheduleSnoozedReminder(settings);
    return true;
  }

  private updateState(update: Partial<ReminderRuntimeState>): void {
    this.options.saveState({ ...this.options.loadState(), ...update });
  }

  private clearSnooze(): void {
    if (this.options.loadState().snoozedUntil !== null) {
      this.updateState({ snoozedUntil: null });
    }
  }

  private hasIncompleteHabits(): boolean {
    const { date, habits } = this.options.getTodayState();
    if (
      habits.some(
        ({ completed, frequency }) =>
          !completed && isLastDayOfHabitPeriod(frequency, date)
      )
    ) {
      return true;
    }

    this.clearSnooze();
    return false;
  }

  private isReminderSnoozedOrSent(): boolean {
    const { lastReminderSentAt, snoozedUntil } = this.options.loadState();
    return (
      (snoozedUntil !== null && new Date(snoozedUntil) > new Date()) ||
      wasSentToday(lastReminderSentAt)
    );
  }

  private deliver(
    showNotification: () => void,
    toStateUpdate: (sentAt: string) => Partial<ReminderRuntimeState>
  ): boolean {
    if (!this.hasIncompleteHabits()) {
      return false;
    }

    showNotification();
    this.updateState(toStateUpdate(new Date().toISOString()));
    return true;
  }

  private maybeDeliverReminder(showNotification: () => void): void {
    if (!this.isReminderSnoozedOrSent()) {
      this.deliver(showNotification, (sentAt) => ({
        lastReminderSentAt: sentAt,
        snoozedUntil: null,
      }));
    }
  }

  private maybeDeliverSnoozedReminder(settings: AppSettings): boolean {
    const { snoozedUntil } = this.options.loadState();
    if (
      !settings.reminderEnabled ||
      snoozedUntil === null ||
      new Date(snoozedUntil) > new Date()
    ) {
      return false;
    }

    return this.deliver(
      () =>
        this.options.notifier.showSnoozedReminder(
          settings.reminderSnoozeMinutes
        ),
      (sentAt) => ({ lastReminderSentAt: sentAt, snoozedUntil: null })
    );
  }

  private maybeDeliverMidnightWarning(): void {
    const { lastMidnightWarningSentAt } = this.options.loadState();
    if (!wasSentToday(lastMidnightWarningSentAt)) {
      this.deliver(this.options.notifier.showMidnightWarning, (sentAt) => ({
        lastMidnightWarningSentAt: sentAt,
      }));
    }
  }

  private maybeDeliverMissedReminderWarning(settings: AppSettings): boolean {
    const { lastMissedReminderSentAt } = this.options.loadState();
    if (
      !settings.reminderEnabled ||
      this.isReminderSnoozedOrSent() ||
      wasSentToday(lastMissedReminderSentAt) ||
      !isPastTimeToday(settings.reminderTime)
    ) {
      return false;
    }

    return this.deliver(
      this.options.notifier.showMissedReminderWarning,
      (sentAt) => ({
        lastMidnightWarningSentAt: sentAt,
        lastMissedReminderSentAt: sentAt,
        lastReminderSentAt: sentAt,
        snoozedUntil: null,
      })
    );
  }

  private runCatchUpChecks(settings: AppSettings): void {
    if (this.maybeDeliverSnoozedReminder(settings)) {
      return;
    }

    if (isPastTimeToday(MIDNIGHT_WARNING_TIME)) {
      if (!this.maybeDeliverMissedReminderWarning(settings)) {
        this.maybeDeliverMidnightWarning();
      }
      return;
    }

    if (settings.reminderEnabled && isPastTimeToday(settings.reminderTime)) {
      this.maybeDeliverReminder(this.options.notifier.showCatchUpReminder);
    }
  }

  private scheduleSnoozedReminder(settings: AppSettings): void {
    clearTimeout(this.snoozeTimeout);

    const { snoozedUntil } = this.options.loadState();
    if (snoozedUntil !== null) {
      this.snoozeTimeout = setTimeout(
        () => {
          this.maybeDeliverSnoozedReminder(settings);
        },
        msUntil(snoozedUntil, new Date())
      );
    }
  }
}

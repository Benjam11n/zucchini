import type { showWindDownReminder } from "@/main/features/reminders/notifications";
import type { AppSettings } from "@/shared/domain/settings";
import type { WindDownRuntimeState } from "@/shared/domain/wind-down-runtime-state";
import type { TodayState } from "@/shared/read-models/today-state";

import { isPastTimeToday, scheduleDaily, wasSentToday } from "./reminder-time";

interface WindDownReminderSchedulerOptions {
  getTodayState: () => TodayState;
  loadState: () => WindDownRuntimeState;
  notifier: { showWindDownReminder: typeof showWindDownReminder };
  onOpenWindDown: () => void;
  saveState: (state: WindDownRuntimeState) => void;
}

export class WindDownReminderScheduler {
  private readonly options: WindDownReminderSchedulerOptions;
  private cancelReminder: (() => void) | undefined;

  constructor(options: WindDownReminderSchedulerOptions) {
    this.options = options;
  }

  cancel(): void {
    this.cancelReminder?.();
  }

  schedule({ windDownTime }: AppSettings): void {
    this.cancel();
    if (isPastTimeToday(windDownTime)) {
      this.deliverReminder();
    }
    this.cancelReminder = scheduleDaily(windDownTime, () =>
      this.deliverReminder()
    );
  }

  private deliverReminder(): void {
    const { getTodayState, loadState, notifier, onOpenWindDown, saveState } =
      this.options;
    const { windDown } = getTodayState();

    if (
      windDown.totalCount === 0 ||
      windDown.isComplete ||
      wasSentToday(loadState().lastReminderSentAt)
    ) {
      return;
    }

    notifier.showWindDownReminder(onOpenWindDown);
    saveState({ lastReminderSentAt: new Date().toISOString() });
  }
}

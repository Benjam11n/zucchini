import { SqliteAppRepository } from "@/main/infra/persistence/sqlite-app-repository";
import { createDefaultAppSettings } from "@/shared/domain/settings";
import type { TodayState } from "@/shared/read-models/today-state";
import { createEmptyTodayDetails } from "@/test/fixtures/today-state";

import { createReminderCoordinator } from "./coordinator";

describe("reminder coordinator", () => {
  it("opens wind down from its reminder and sends the reminder once a day", () => {
    const repository = new SqliteAppRepository({ databasePath: ":memory:" });
    repository.initializeSchema();
    const settings = { ...createDefaultAppSettings(), windDownTime: "00:00" };
    const todayState: TodayState = {
      ...createEmptyTodayDetails("2026-01-15"),
      date: "2026-01-15",
      dayStatus: null,
      focusMinutes: 0,
      habits: [],
      settings,
      streak: {
        availableFreezes: 0,
        bestStreak: 0,
        currentStreak: 0,
        lastEvaluatedDate: "2026-01-14",
      },
      windDown: {
        actions: [],
        completedCount: 0,
        date: "2026-01-15",
        isComplete: false,
        totalCount: 1,
      },
    };
    const onOpenWindDown = vi.fn();
    const coordinator = createReminderCoordinator({
      getTodayState: () => todayState,
      notifier: {
        showCatchUpReminder: vi.fn(),
        showIncompleteReminder: vi.fn(),
        showMidnightWarning: vi.fn(),
        showMissedReminderWarning: vi.fn(),
        showSnoozedReminder: vi.fn(),
        showWindDownReminder: (onClick) => onClick(),
      },
      onOpenWindDown,
      repository,
    });

    coordinator.schedule(settings);
    coordinator.schedule(settings);
    coordinator.cancel();

    expect(onOpenWindDown).toHaveBeenCalledOnce();
  });
});

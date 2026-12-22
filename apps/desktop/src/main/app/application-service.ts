import { syncRollingState } from "@/main/features/streaks/sync-service";
import { buildTodayState } from "@/main/features/today/state-builder";
import type { SqliteAppRepository } from "@/main/infra/persistence/sqlite-app-repository";
import type { ApplicationService } from "@/main/ports/application-service";
import type {
  AppCommand,
  ResultForAppCommandType,
} from "@/shared/contracts/ipc/app-command-registry";
import type {
  AppQuery,
  ResultForAppQueryType,
} from "@/shared/contracts/ipc/app-query-registry";
import type { Clock } from "@/shared/domain/clock";
import { toDateKeyInTimeZone } from "@/shared/domain/date-key";
import type { HabitStatusPatch } from "@/shared/read-models/habit-status-patch";
import type { TodayState } from "@/shared/read-models/today-state";

import {
  getHistoryDay,
  getHistorySummary,
  getHistorySummaryInRange,
  getHistoryYears,
  getInsightsDashboard,
  getWeeklyReview,
  getWeeklyReviewOverview,
} from "./history-reads";

type CommandHandlers = {
  [K in AppCommand["type"]]: (
    command: Extract<AppCommand, { type: K }>
  ) => ResultForAppCommandType<K>;
};
type QueryHandlers = {
  [K in AppQuery["type"]]: (
    query: Extract<AppQuery, { type: K }>
  ) => ResultForAppQueryType<K>;
};

export class AppApplicationService implements ApplicationService {
  private readonly repository: SqliteAppRepository;
  private readonly clock: Clock;
  private initialized = false;

  constructor(repository: SqliteAppRepository, clock: Clock) {
    this.repository = repository;
    this.clock = clock;
  }

  initialize(): void {
    if (this.initialized) {
      return;
    }

    this.repository.initializeSchema();
    this.repository.seedDefaults();
    this.initialized = true;
  }

  execute<K extends AppCommand["type"]>(
    command: { [P in K]: Extract<AppCommand, { type: P }> }[K]
  ): ResultForAppCommandType<K> {
    return this.run(command.type, () =>
      this.commandHandlers[command.type](command)
    );
  }

  read<K extends AppQuery["type"]>(
    query: { [P in K]: Extract<AppQuery, { type: P }> }[K]
  ): ResultForAppQueryType<K> {
    return this.run(query.type, () => this.queryHandlers[query.type](query));
  }

  /** Settles past days first, so every command and query sees current streaks. */
  private run<A>(label: string, handler: () => A): A {
    this.initialize();
    return this.repository.runInTransaction(label, () => {
      syncRollingState(this.repository, this.clock);
      return handler();
    });
  }

  private nowIso(): string {
    return this.clock.now().toISOString();
  }

  private getTodayState(): TodayState {
    return buildTodayState(this.repository, this.clock);
  }

  private getHabitStatusPatch(habitId: number): HabitStatusPatch {
    const { categoryStreaks, habits, streak } = this.getTodayState();
    const habit = habits.find(({ id }) => id === habitId);
    if (!habit) {
      throw new Error(`Habit ${habitId} is not scheduled for today.`);
    }

    return { categoryStreaks, habit, streak };
  }

  private adjustHabitProgress(
    habitId: number,
    delta: number
  ): HabitStatusPatch {
    this.repository.history.adjustHabitProgress(
      this.clock.todayKey(),
      habitId,
      delta,
      this.nowIso()
    );
    return this.getHabitStatusPatch(habitId);
  }

  private changeScheduleKeepingProgress(
    habitId: number,
    change: (today: string) => void
  ): TodayState {
    const { habits, history } = this.repository;
    const today = this.clock.todayKey();
    const progress =
      history.getHabitWithStatus(today, habitId)?.completedCount ?? 0;

    change(today);
    history.ensureStatusRowsForDate(today);
    history.setHabitProgress(
      today,
      habitId,
      Math.min(progress, habits.getHabitById(habitId)?.targetCount ?? 0)
    );
    return this.getTodayState();
  }

  private getOtherHabitIds(habitId: number): number[] {
    return this.repository.habits
      .getHabits()
      .map(({ id }) => id)
      .filter((id) => id !== habitId);
  }

  private readonly commandHandlers: CommandHandlers = {
    "focusQuotaGoal.archive": ({ payload }) => {
      this.repository.focusQuotaGoals.archiveGoal(
        payload.goalId,
        this.nowIso()
      );
      return this.getTodayState();
    },
    "focusQuotaGoal.unarchive": ({ payload }) => {
      this.repository.focusQuotaGoals.unarchiveGoal(
        payload.goalId,
        this.nowIso()
      );
      return this.getTodayState();
    },
    "focusQuotaGoal.upsert": ({ payload }) => {
      this.repository.focusQuotaGoals.upsertGoal(
        payload.frequency,
        payload.targetMinutes,
        this.nowIso()
      );
      return this.getTodayState();
    },
    "focusSession.record": ({ payload }) =>
      this.repository.focusSessions.insertSession({
        ...payload,
        completedDate: toDateKeyInTimeZone(
          new Date(payload.completedAt),
          this.clock.timezone()
        ),
      }),
    "focusTimer.saveState": ({ payload }) =>
      this.repository.focusTimerState.saveState(payload),
    "habit.archive": ({ payload }) => {
      this.repository.habits.setHabitArchived(payload.habitId, true);
      return this.getTodayState();
    },
    "habit.create": ({ payload }) => {
      const { habits } = this.repository;
      const habitId = habits.insertHabit(payload, this.nowIso());
      habits.reorderHabits([habitId, ...this.getOtherHabitIds(habitId)]);
      return this.getTodayState();
    },
    "habit.decrementProgress": ({ payload }) =>
      this.adjustHabitProgress(payload.habitId, -1),
    "habit.incrementProgress": ({ payload }) =>
      this.adjustHabitProgress(payload.habitId, 1),
    "habit.pause": ({ payload }) => {
      this.repository.habits.pauseHabit(payload.habitId, this.nowIso());
      this.repository.history.removeStatusRowsForDate(
        this.clock.todayKey(),
        payload.habitId
      );
      return this.getTodayState();
    },
    "habit.rename": ({ payload }) => {
      this.repository.habits.renameHabit(payload.habitId, payload.name);
      return this.getTodayState();
    },
    "habit.reorder": ({ payload: { habitIds } }) => {
      const { habits } = this.repository;
      const activeHabitIds = new Set(habits.getHabits().map(({ id }) => id));
      if (
        habitIds.length === activeHabitIds.size &&
        habitIds.every((habitId) => activeHabitIds.has(habitId))
      ) {
        habits.reorderHabits(habitIds);
      }
      return this.getTodayState();
    },
    "habit.resume": ({ payload }) => {
      this.repository.habits.resumeHabit(payload.habitId, this.nowIso());
      return this.getTodayState();
    },
    "habit.toggle": ({ payload }) => {
      this.repository.history.toggleHabit(
        this.clock.todayKey(),
        payload.habitId,
        this.nowIso()
      );
      return this.getHabitStatusPatch(payload.habitId);
    },
    "habit.unarchive": ({ payload: { habitId } }) => {
      const { habits } = this.repository;
      habits.setHabitArchived(habitId, false);
      habits.reorderHabits([...this.getOtherHabitIds(habitId), habitId]);
      // The restored habit's own streak still has to catch up to yesterday.
      syncRollingState(this.repository, this.clock);
      return this.getTodayState();
    },
    "habit.updateCategory": ({ payload }) => {
      this.repository.habits.updateHabitCategory(
        payload.habitId,
        payload.category
      );
      return this.getTodayState();
    },
    "habit.updateFrequency": ({ payload }) =>
      this.changeScheduleKeepingProgress(payload.habitId, (today) => {
        this.repository.history.removeStatusRowsForDate(today, payload.habitId);
        this.repository.habits.updateHabitFrequency(
          payload.habitId,
          payload.frequency,
          payload.targetCount
        );
      }),
    "habit.updateTargetCount": ({ payload }) =>
      this.changeScheduleKeepingProgress(payload.habitId, () => {
        this.repository.habits.updateHabitTargetCount(
          payload.habitId,
          payload.targetCount
        );
      }),
    "habit.updateWeekdays": ({ payload }) =>
      this.changeScheduleKeepingProgress(payload.habitId, (today) => {
        this.repository.history.removeStatusRowsForDate(today, payload.habitId);
        this.repository.habits.updateHabitWeekdays(
          payload.habitId,
          payload.selectedWeekdays
        );
      }),
    "settings.update": ({ payload }) =>
      this.repository.settings.saveSettings(payload),
    "today.setDayStatus": ({ payload: { kind } }) => {
      const { history } = this.repository;
      const today = this.clock.todayKey();
      if (kind) {
        history.setDayStatus(today, kind, this.nowIso());
      } else {
        if (history.getDayStatus(today)?.kind === "rescheduled") {
          history.clearHabitCarryoversFromSourceDate(today);
        }
        history.clearDayStatus(today);
      }
      return this.getTodayState();
    },
    "today.toggleCarryover": ({ payload }) => {
      this.repository.history.toggleHabitCarryover(
        this.clock.todayKey(),
        payload.sourceDate,
        payload.habitId,
        this.nowIso()
      );
      return this.getTodayState();
    },
    "windDown.createAction": ({ payload }) => {
      this.repository.windDownActions.createAction(payload.name, this.nowIso());
      return this.getTodayState();
    },
    "windDown.deleteAction": ({ payload }) => {
      this.repository.windDownActions.deleteAction(payload.actionId);
      return this.getTodayState();
    },
    "windDown.renameAction": ({ payload }) => {
      this.repository.windDownActions.renameAction(
        payload.actionId,
        payload.name
      );
      return this.getTodayState();
    },
    "windDown.toggleAction": ({ payload }) => {
      this.repository.windDownActions.toggleAction(
        this.clock.todayKey(),
        payload.actionId,
        this.nowIso()
      );
      return this.getTodayState();
    },
  };

  private readonly queryHandlers: QueryHandlers = {
    "focusSession.list": ({ payload }) =>
      this.repository.focusSessions.listRecentSessions(payload?.limit),
    "focusTimer.getState": () => this.repository.focusTimerState.getState(),
    "habit.list": () => this.repository.habits.getHabits(),
    "history.getDay": ({ payload }) =>
      getHistoryDay(this.repository, this.clock, payload.date),
    "history.summary": ({ payload }) =>
      getHistorySummary(this.repository, this.clock, payload?.limit),
    "history.summaryYear": ({ payload }) =>
      getHistorySummaryInRange(this.repository, this.clock, {
        endDate: `${payload.year}-12-31`,
        startDate: `${payload.year}-01-01`,
      }),
    "history.years": () => getHistoryYears(this.repository, this.clock),
    "insights.dashboard": ({ payload }) =>
      getInsightsDashboard(this.repository, this.clock, payload?.rangeDays),
    "today.get": () => this.getTodayState(),
    "weeklyReview.get": ({ payload }) =>
      getWeeklyReview(this.repository, payload.weekStart),
    "weeklyReview.overview": () =>
      getWeeklyReviewOverview(this.repository, this.clock),
  };
}

import { buildInsightsDashboard } from "@/main/features/insights/builder";
import {
  buildHistoricalHabitsByDate,
  buildTodayPreviewSummary,
  buildTodayState,
} from "@/main/features/today/state-builder";
import {
  buildWeeklyReview,
  buildWeeklyReviewOverview,
} from "@/main/features/weekly-review/builder";
import type { SqliteAppRepository } from "@/main/infra/persistence/sqlite-app-repository";
import type { Clock } from "@/shared/domain/clock";
import {
  addDays,
  endOfIsoWeek,
  getPreviousCompletedIsoWeek,
  startOfIsoWeek,
} from "@/shared/domain/date-key";
import type { FocusSession } from "@/shared/domain/focus-session";
import { toFocusMinutes } from "@/shared/domain/focus-session";
import { getHabitCategoryProgress, isDailyHabit } from "@/shared/domain/habit";
import type { HistoryDay, HistorySummaryDay } from "@/shared/domain/history";
import type {
  InsightsDashboard,
  InsightsRangeDays,
} from "@/shared/domain/insights";
import type { DailySummary } from "@/shared/domain/streak";
import type {
  WeeklyReview,
  WeeklyReviewOverview,
} from "@/shared/domain/weekly-review";
import type { TodayState } from "@/shared/read-models/today-state";

function getFocusMinutesByDate(
  sessions: readonly FocusSession[]
): Map<string, number> {
  const secondsByDate = new Map<string, number>();
  for (const { completedDate, durationSeconds } of sessions) {
    secondsByDate.set(
      completedDate,
      (secondsByDate.get(completedDate) ?? 0) + durationSeconds
    );
  }

  return new Map(
    [...secondsByDate].map(([date, seconds]) => [date, toFocusMinutes(seconds)])
  );
}

/** `summaries` are newest first. */
function buildHistoryDays(
  repository: SqliteAppRepository,
  summaries: DailySummary[],
  todayState: TodayState
) {
  const oldestDate = summaries.at(-1)?.date;
  const newestDate = summaries[0]?.date;
  if (!oldestDate || !newestDate) {
    return [];
  }

  const focusMinutesByDate = getFocusMinutesByDate(
    repository.focusSessions.listSessionsInRange(oldestDate, newestDate)
  );
  const habitsByDate = buildHistoricalHabitsByDate(
    repository.history.getHistoricalHabitPeriodStatusesOverlappingRange(
      oldestDate,
      newestDate
    )
  );

  return summaries.map((summary) => {
    const habits =
      summary.date === todayState.date
        ? todayState.habits
        : (habitsByDate.get(summary.date) ?? []);

    return {
      categoryProgress: getHabitCategoryProgress(habits.filter(isDailyHabit)),
      date: summary.date,
      focusMinutes: focusMinutesByDate.get(summary.date) ?? 0,
      habits,
      summary,
    };
  });
}

function buildHistorySummaries(
  ...args: Parameters<typeof buildHistoryDays>
): HistorySummaryDay[] {
  return buildHistoryDays(...args).map(({ habits: _habits, ...day }) => day);
}

export function getHistoryYears(
  repository: SqliteAppRepository,
  clock: Clock
): number[] {
  return [
    ...new Set([
      Number(clock.todayKey().slice(0, 4)),
      ...repository.history.getSettledHistoryYears(),
    ]),
  ].toSorted((left, right) => right - left);
}

export function getHistorySummary(
  repository: SqliteAppRepository,
  clock: Clock,
  limit?: number
): HistorySummaryDay[] {
  const todayState = buildTodayState(repository, clock);

  return buildHistorySummaries(
    repository,
    [
      buildTodayPreviewSummary(todayState, clock.now().toISOString()),
      ...repository.history.getSettledHistory(
        limit === undefined ? undefined : limit - 1
      ),
    ],
    todayState
  );
}

export function getHistorySummaryInRange(
  repository: SqliteAppRepository,
  clock: Clock,
  { endDate, startDate }: { endDate: string; startDate: string }
): HistorySummaryDay[] {
  const todayState = buildTodayState(repository, clock);
  const summaries = repository.history
    .getDailySummariesInRange(startDate, endDate)
    .filter(({ date }) => date !== todayState.date)
    .toReversed();
  if (todayState.date >= startDate && todayState.date <= endDate) {
    summaries.unshift(
      buildTodayPreviewSummary(todayState, clock.now().toISOString())
    );
  }

  return buildHistorySummaries(repository, summaries, todayState);
}

export function getHistoryDay(
  repository: SqliteAppRepository,
  clock: Clock,
  date: string
): HistoryDay {
  const todayState = buildTodayState(repository, clock);
  const isToday = date === todayState.date;
  const summary = isToday
    ? buildTodayPreviewSummary(todayState, clock.now().toISOString())
    : repository.history.getDailySummariesInRange(date, date)[0];
  const [day] = summary
    ? buildHistoryDays(repository, [summary], todayState)
    : [];
  if (!day) {
    throw new Error(`History day ${date} was not found.`);
  }

  return {
    ...day,
    focusQuotaGoals: isToday
      ? todayState.focusQuotaGoals
      : repository.history.getHistoricalFocusQuotaGoalsWithStatus(date),
  };
}

function getPeriodRecords(
  repository: SqliteAppRepository,
  start: string,
  end: string
) {
  return {
    dailySummaries: repository.history.getDailySummariesInRange(start, end),
    focusSessions: repository.focusSessions.listSessionsInRange(start, end),
    habitStatuses: repository.history.getHabitPeriodStatusesEndingInRange(
      start,
      end
    ),
  };
}

export function getWeeklyReviewOverview(
  repository: SqliteAppRepository,
  clock: Clock
): WeeklyReviewOverview {
  const { firstDate, latestDate } = repository.history.getTrackedDateRange();
  const latestWeek = getPreviousCompletedIsoWeek(clock.todayKey());

  if (!firstDate || !latestDate || latestDate < latestWeek.weekStart) {
    return { availableWeeks: [], latestReview: null, trend: [] };
  }

  return buildWeeklyReviewOverview(
    getPeriodRecords(repository, startOfIsoWeek(firstDate), latestWeek.weekEnd)
  );
}

export function getWeeklyReview(
  repository: SqliteAppRepository,
  date: string
): WeeklyReview {
  const weekStart = startOfIsoWeek(date);

  return buildWeeklyReview({
    ...getPeriodRecords(repository, weekStart, endOfIsoWeek(weekStart)),
    weekStart,
  });
}

export function getInsightsDashboard(
  repository: SqliteAppRepository,
  clock: Clock,
  rangeDays: InsightsRangeDays = 30
): InsightsDashboard {
  const today = clock.todayKey();
  const records = getPeriodRecords(
    repository,
    addDays(today, -rangeDays * 2),
    addDays(today, -1)
  );
  const activeHabitIds = new Set(
    repository.habits.getHabits().map(({ id }) => id)
  );

  return buildInsightsDashboard({
    ...records,
    habitStatuses: records.habitStatuses.filter(({ habitId }) =>
      activeHabitIds.has(habitId)
    ),
    nowDate: today,
    rangeDays,
    streak: repository.streaks.getPersistedStreakState(),
    timezone: clock.timezone(),
  });
}

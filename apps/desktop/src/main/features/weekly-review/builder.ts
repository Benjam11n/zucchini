import { formatDateKey } from "@/shared/domain/date-format";
import {
  addDays,
  endOfIsoWeek,
  startOfIsoWeek,
} from "@/shared/domain/date-key";
import { toFocusMinutes } from "@/shared/domain/focus-session";
import type { FocusSession } from "@/shared/domain/focus-session";
import type { HabitPeriodStatusSnapshot } from "@/shared/domain/habit-period-status-snapshot";
import type { DailySummary } from "@/shared/domain/streak";
import type {
  WeeklyReview,
  WeeklyReviewDayPoint,
  WeeklyReviewHabitHeatmapCellStatus,
  WeeklyReviewHabitHeatmapRow,
  WeeklyReviewHabitMetric,
  WeeklyReviewOverview,
} from "@/shared/domain/weekly-review";

const TREND_WEEK_COUNT = 8;

interface PeriodRecords {
  dailySummaries: DailySummary[];
  focusSessions: FocusSession[];
  habitStatuses: HabitPeriodStatusSnapshot[];
}

function toRate(completed: number, total: number): number {
  return total === 0 ? 0 : Math.round((completed / total) * 100);
}

function getWeekLabel(weekStart: string, weekEnd: string): string {
  return [weekStart, weekEnd]
    .map((date) => formatDateKey(date, "shortDate", "en-US"))
    .join(" - ");
}

function getOpportunities(statuses: HabitPeriodStatusSnapshot[]) {
  let completedOpportunities = 0;
  let opportunities = 0;
  for (const { completedCount, targetCount } of statuses) {
    completedOpportunities += Math.min(targetCount, completedCount);
    opportunities += targetCount;
  }

  return {
    completedOpportunities,
    completionRate: toRate(completedOpportunities, opportunities),
    missedOpportunities: opportunities - completedOpportunities,
    opportunities,
  };
}

function getDayStatus(
  summary: DailySummary | undefined
): WeeklyReviewDayPoint["status"] {
  if (summary?.dayStatus) {
    return summary.dayStatus;
  }
  if (summary?.freezeUsed) {
    return "freeze";
  }
  return summary?.allCompleted ? "complete" : "missed";
}

function buildDayPoint(
  date: string,
  summary: DailySummary | undefined,
  dailyStatuses: HabitPeriodStatusSnapshot[]
): WeeklyReviewDayPoint {
  const completedHabitCount = dailyStatuses.filter(
    ({ completed }) => completed
  ).length;
  const isTracked = dailyStatuses.length > 0;

  return {
    completedHabitCount,
    completionRate: isTracked
      ? toRate(completedHabitCount, dailyStatuses.length)
      : null,
    date,
    label: formatDateKey(date, "shortDateWithDayLong", "en-US"),
    shortLabel: formatDateKey(date, "shortWeekday", "en-US"),
    status: isTracked ? getDayStatus(summary) : "empty",
  };
}

/** `statuses` are oldest first, so the last one has the habit's latest details. */
function buildHabitMetrics(
  statuses: HabitPeriodStatusSnapshot[]
): WeeklyReviewHabitMetric[] {
  return [...Map.groupBy(statuses, ({ habitId }) => habitId).values()].flatMap(
    (habitStatuses) => {
      const latest = habitStatuses.at(-1);
      return latest
        ? {
            ...getOpportunities(habitStatuses),
            category: latest.category,
            frequency: latest.frequency,
            habitId: latest.habitId,
            name: latest.name,
            sortOrder: latest.sortOrder,
          }
        : [];
    }
  );
}

function compareHabits(
  left: WeeklyReviewHabitMetric,
  right: WeeklyReviewHabitMetric
): number {
  return (
    left.sortOrder - right.sortOrder || left.name.localeCompare(right.name)
  );
}

function getCellStatus(
  status: HabitPeriodStatusSnapshot | undefined
): WeeklyReviewHabitHeatmapCellStatus {
  if (!status) {
    return "not-scheduled";
  }
  if (status.completedCount >= status.targetCount) {
    return "complete";
  }
  return status.completedCount > 0 ? "partial" : "missed";
}

function buildHabitHeatmapRows(
  dailyStatuses: HabitPeriodStatusSnapshot[],
  weekDates: string[]
): WeeklyReviewHabitHeatmapRow[] {
  return buildHabitMetrics(dailyStatuses)
    .toSorted(
      (left, right) =>
        left.completionRate - right.completionRate ||
        right.missedOpportunities - left.missedOpportunities ||
        right.opportunities - left.opportunities ||
        compareHabits(left, right)
    )
    .map((metric) => ({
      ...metric,
      cells: weekDates.map((date) => ({
        date,
        status: getCellStatus(
          dailyStatuses.find(
            ({ habitId, periodEnd }) =>
              habitId === metric.habitId && periodEnd === date
          )
        ),
        weekdayLabel: formatDateKey(date, "shortWeekday", "en-US"),
      })),
    }));
}

export function buildWeeklyReview({
  dailySummaries,
  focusSessions,
  habitStatuses,
  weekStart,
}: PeriodRecords & { weekStart: string }): WeeklyReview {
  const weekEnd = endOfIsoWeek(weekStart);
  const weekDates = Array.from({ length: 7 }, (_, index) =>
    addDays(weekStart, index)
  );
  const isInWeek = (date: string) => date >= weekStart && date <= weekEnd;

  const summaries = dailySummaries
    .filter(({ date }) => isInWeek(date))
    .toSorted((left, right) => left.date.localeCompare(right.date));
  const statuses = habitStatuses
    .filter(({ periodEnd }) => isInWeek(periodEnd))
    .toSorted((left, right) => left.periodEnd.localeCompare(right.periodEnd));
  const dailyStatuses = statuses.filter(
    ({ frequency }) => frequency === "daily"
  );
  const habitMetrics = buildHabitMetrics(statuses).toSorted(
    (left, right) =>
      right.completionRate - left.completionRate || compareHabits(left, right)
  );

  return {
    completedDays: summaries.filter(({ allCompleted }) => allCompleted).length,
    completionRate: getOpportunities(statuses).completionRate,
    dailyCadence: weekDates.map((date) =>
      buildDayPoint(
        date,
        summaries.find((summary) => summary.date === date),
        dailyStatuses.filter(({ periodEnd }) => periodEnd === date)
      )
    ),
    endingStreak: summaries.at(-1)?.streakCountAfterDay ?? null,
    focusMinutes: toFocusMinutes(
      focusSessions
        .filter(({ completedDate }) => isInWeek(completedDate))
        .reduce((seconds, session) => seconds + session.durationSeconds, 0)
    ),
    freezeDays: summaries.filter(({ freezeUsed }) => freezeUsed).length,
    habitHeatmapRows: buildHabitHeatmapRows(dailyStatuses, weekDates),
    habitMetrics,
    label: getWeekLabel(weekStart, weekEnd),
    mostMissedHabits: habitMetrics
      .filter(({ missedOpportunities }) => missedOpportunities > 0)
      .toSorted(
        (left, right) =>
          right.missedOpportunities - left.missedOpportunities ||
          left.completionRate - right.completionRate ||
          compareHabits(left, right)
      )
      .slice(0, 5),
    restDays: summaries.filter(({ dayStatus }) => dayStatus === "rest").length,
    sickDays: summaries.filter(({ dayStatus }) => dayStatus === "sick").length,
    trackedDays: summaries.length,
    weekEnd,
    weekStart,
  };
}

export function buildWeeklyReviewOverview(
  records: PeriodRecords
): WeeklyReviewOverview {
  const statusesByWeek = Map.groupBy(records.habitStatuses, ({ periodEnd }) =>
    startOfIsoWeek(periodEnd)
  );
  const weekStarts = [
    ...new Set([
      ...statusesByWeek.keys(),
      ...records.dailySummaries.map(({ date }) => startOfIsoWeek(date)),
    ]),
  ]
    .toSorted()
    .toReversed();
  const recentReviews = weekStarts
    .slice(0, TREND_WEEK_COUNT)
    .map((weekStart) => buildWeeklyReview({ ...records, weekStart }));

  return {
    availableWeeks: weekStarts.map((weekStart) => {
      const weekEnd = endOfIsoWeek(weekStart);
      return {
        completionRate: getOpportunities(statusesByWeek.get(weekStart) ?? [])
          .completionRate,
        label: getWeekLabel(weekStart, weekEnd),
        weekEnd,
        weekStart,
      };
    }),
    latestReview: recentReviews[0] ?? null,
    trend: recentReviews
      .toReversed()
      .map(({ completionRate, focusMinutes, label, weekStart }) => ({
        completionRate,
        focusMinutes,
        label,
        weekStart,
      })),
  };
}

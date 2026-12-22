import { formatDateKey, formatDateParts } from "@/shared/domain/date-format";
import {
  addDays,
  endOfIsoWeek,
  parseDateKey,
  startOfIsoWeek,
} from "@/shared/domain/date-key";
import type { FocusSession } from "@/shared/domain/focus-session";
import { toFocusMinutes } from "@/shared/domain/focus-session";
import type { HabitPeriodStatusSnapshot } from "@/shared/domain/habit-period-status-snapshot";
import type {
  InsightsDashboard,
  InsightsHabitLeaderboardItem,
  InsightsMomentum,
  InsightsRangeDays,
  InsightsSmartInsight,
  InsightsSummaryMetric,
  InsightsWeekdayRhythm,
  InsightsWeeklyCompletion,
} from "@/shared/domain/insights";
import type { DailySummary, StreakState } from "@/shared/domain/streak";

interface DateRange {
  end: string;
  start: string;
}

interface Totals {
  completed: number;
  total: number;
}

const WEEKDAYS = [
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
  "Sunday",
];
const WEEKDAY_SHORT_LABELS = WEEKDAYS.map((weekday) => weekday.slice(0, 3));
const TIMES_OF_DAY = [
  { label: "Morning", startHour: 5, subtitle: "5am - 11am" },
  { label: "Afternoon", startHour: 11, subtitle: "11am - 5pm" },
  { label: "Evening", startHour: 17, subtitle: "5pm - 11pm" },
  { label: "Night", startHour: 23, subtitle: "11pm - 5am" },
];

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function toRate({ completed, total }: Totals): number {
  return total === 0 ? 0 : Math.round((completed / total) * 100);
}

function isWithin(date: string, { end, start }: DateRange): boolean {
  return date >= start && date <= end;
}

/** Splits `dayCount` days from `rangeStart` into at most `bucketCount` parts. */
function splitRange(
  rangeStart: string,
  dayCount: number,
  bucketCount: number
): DateRange[] {
  const bucketSize = Math.ceil(dayCount / bucketCount);
  const buckets: DateRange[] = [];
  for (let offset = 0; offset < dayCount; offset += bucketSize) {
    buckets.push({
      end: addDays(rangeStart, Math.min(offset + bucketSize, dayCount) - 1),
      start: addDays(rangeStart, offset),
    });
  }
  return buckets;
}

function getCompletedCount(status: HabitPeriodStatusSnapshot): number {
  return Math.min(status.targetCount, status.completedCount);
}

function getTotals(statuses: HabitPeriodStatusSnapshot[]): Totals {
  let completed = 0;
  let total = 0;
  for (const status of statuses) {
    completed += getCompletedCount(status);
    total += status.targetCount;
  }
  return { completed, total };
}

/** Buckets without any opportunity are skipped so they do not read as a drop. */
function getRateTrend(
  statuses: HabitPeriodStatusSnapshot[],
  buckets: DateRange[]
): number[] {
  return buckets
    .map((bucket) =>
      getTotals(statuses.filter(({ periodEnd }) => isWithin(periodEnd, bucket)))
    )
    .filter(({ total }) => total > 0)
    .map(toRate);
}

function getFocusMinutes(sessions: FocusSession[]): number {
  return toFocusMinutes(
    sessions.reduce((seconds, session) => seconds + session.durationSeconds, 0)
  );
}

function formatFocusMinutes(minutes: number): string {
  const hours = Math.floor(minutes / 60);
  const remainingMinutes = minutes % 60;

  return [
    hours > 0 && `${hours}h`,
    (remainingMinutes > 0 || hours === 0) && `${remainingMinutes}m`,
  ]
    .filter(Boolean)
    .join(" ");
}

function buildMomentum(
  currentRate: number,
  previousRate: number,
  currentStreak: number,
  sparkline: number[]
): InsightsMomentum {
  const trendScore = clamp(50 + (currentRate - previousRate) * 2, 0, 100);
  const streakScore = clamp(currentStreak * 8, 0, 100);
  const score = Math.round(
    currentRate * 0.65 + trendScore * 0.2 + streakScore * 0.15
  );

  let label = "Building momentum";
  if (score >= 80) {
    label = "Strong momentum";
  } else if (score < 50) {
    label = "Needs attention";
  }

  return { label, score, sparkline };
}

function buildWeeklyCompletion(
  statuses: HabitPeriodStatusSnapshot[],
  { end, start }: DateRange
): InsightsWeeklyCompletion[] {
  const weeks: InsightsWeeklyCompletion[] = [];

  for (
    let weekStart = startOfIsoWeek(start);
    weekStart <= end;
    weekStart = addDays(weekStart, 7)
  ) {
    const isoWeekEnd = endOfIsoWeek(weekStart);
    const weekEnd = isoWeekEnd <= end ? isoWeekEnd : end;
    let completed = 0;
    let missed = 0;
    let partial = 0;

    for (const status of statuses) {
      if (!isWithin(status.periodEnd, { end: weekEnd, start: weekStart })) {
        continue;
      }

      const count = getCompletedCount(status);
      missed += status.targetCount - count;
      if (count === status.targetCount) {
        completed += count;
      } else {
        partial += count;
      }
    }

    const total = completed + missed + partial;
    weeks.push({
      completedCount: completed,
      completedPercent: toRate({ completed, total }),
      label: formatDateKey(weekStart, "shortDate", "en-US"),
      missedCount: missed,
      missedPercent: toRate({ completed: missed, total }),
      partialCount: partial,
      partialPercent: toRate({ completed: partial, total }),
      totalCount: total,
      weekEnd,
      weekStart,
    });
  }

  return weeks;
}

function getTimeOfDay(hour: number): string {
  return (
    TIMES_OF_DAY.findLast(({ startHour }) => hour >= startHour)?.label ??
    "Night"
  );
}

function buildWeekdayRhythm(
  statuses: HabitPeriodStatusSnapshot[],
  timezone: string
): InsightsWeekdayRhythm {
  const counts = new Map<string, number>();

  for (const status of statuses) {
    if (status.completedCount === 0 || !status.completedAt) {
      continue;
    }

    const { hour, weekday } = Object.fromEntries(
      formatDateParts(
        new Date(status.completedAt),
        "weekdayHour24",
        "en-US",
        timezone
      ).map(({ type, value }) => [type, value])
    );
    const cell = `${weekday} ${getTimeOfDay(Number(hour))}`;
    counts.set(cell, (counts.get(cell) ?? 0) + 1);
  }

  const maxCompletionCount = Math.max(0, ...counts.values());

  return {
    cells: TIMES_OF_DAY.flatMap(({ label: timeOfDay }) =>
      WEEKDAY_SHORT_LABELS.map((weekday) => {
        const cell = `${weekday} ${timeOfDay}`;
        const completionCount = counts.get(cell) ?? 0;
        return {
          completionCount,
          intensity: toRate({
            completed: completionCount,
            total: maxCompletionCount,
          }),
          label: `${cell}: ${completionCount} ${completionCount === 1 ? "completion" : "completions"}`,
          timeOfDay,
          weekday,
        };
      })
    ),
    hasData: maxCompletionCount > 0,
    maxCompletionCount,
    subtitle: "Completion timing",
    timeOfDayLabels: TIMES_OF_DAY.map(
      ({ label, subtitle }) => `${label}\n${subtitle}`
    ),
    title: "Weekday rhythm",
    weekdayLabels: WEEKDAY_SHORT_LABELS,
  };
}

function buildHabitLeaderboard(
  statuses: HabitPeriodStatusSnapshot[],
  buckets: DateRange[]
): InsightsHabitLeaderboardItem[] {
  return [...Map.groupBy(statuses, ({ habitId }) => habitId).values()]
    .flatMap((habitStatuses) => {
      const latest = habitStatuses.at(-1);
      if (!latest) {
        return [];
      }

      const totals = getTotals(habitStatuses);
      return {
        category: latest.category,
        completedCount: totals.completed,
        completionRate: toRate(totals),
        habitId: latest.habitId,
        name: latest.name,
        sortOrder: latest.sortOrder,
        totalCount: totals.total,
        trend: getRateTrend(habitStatuses, buckets),
      };
    })
    .toSorted(
      (left, right) =>
        right.completionRate - left.completionRate ||
        left.sortOrder - right.sortOrder ||
        left.name.localeCompare(right.name)
    )
    .slice(0, 5)
    .map(({ sortOrder: _sortOrder, ...habit }, index) => ({
      ...habit,
      rank: index + 1,
    }));
}

/** Completion rate per group, lowest first. */
function getRatesBy<K>(
  statuses: HabitPeriodStatusSnapshot[],
  getKey: (status: HabitPeriodStatusSnapshot) => K
): { key: K; rate: number }[] {
  return [...Map.groupBy(statuses, getKey)]
    .map(([key, group]) => ({ key, rate: toRate(getTotals(group)) }))
    .toSorted((left, right) => left.rate - right.rate);
}

function buildSmartInsights(
  statuses: HabitPeriodStatusSnapshot[],
  currentRate: number,
  previousRate: number,
  rangeDays: InsightsRangeDays
): InsightsSmartInsight[] {
  const delta = currentRate - previousRate;
  const insights: InsightsSmartInsight[] = [
    {
      body: `Completion rate is ${delta > 0 ? "+" : ""}${delta}% vs previous ${rangeDays} days.`,
      severity: delta >= 0 ? "positive" : "warning",
      title:
        delta > 0 ? "Consistency is improving." : "Consistency is slipping.",
    },
  ];

  const [weakestWeekday] = getRatesBy(
    statuses.filter(({ frequency }) => frequency === "daily"),
    ({ periodEnd }) => WEEKDAYS[(parseDateKey(periodEnd).getDay() + 6) % 7]
  );
  if (weakestWeekday) {
    insights.push({
      body: `${weakestWeekday.key}s have the lowest completion rate at ${weakestWeekday.rate}%.`,
      severity: "warning",
      title: `${weakestWeekday.key}s need attention.`,
    });
  }

  const strongestCategory = getRatesBy(statuses, ({ category }) => category).at(
    -1
  );
  if (strongestCategory) {
    insights.push({
      body: `${strongestCategory.rate}% completion across recent opportunities.`,
      severity: "positive",
      title: `${strongestCategory.key} is your strongest category.`,
    });
  }

  return insights;
}

export function buildInsightsDashboard({
  dailySummaries,
  focusSessions,
  habitStatuses,
  nowDate,
  rangeDays,
  streak,
  timezone,
}: {
  dailySummaries: DailySummary[];
  focusSessions: FocusSession[];
  habitStatuses: HabitPeriodStatusSnapshot[];
  nowDate: string;
  rangeDays: InsightsRangeDays;
  streak: StreakState;
  timezone: string;
}): InsightsDashboard {
  const current = {
    end: addDays(nowDate, -1),
    start: addDays(nowDate, -rangeDays),
  };
  const previous = {
    end: addDays(current.start, -1),
    start: addDays(current.start, -rangeDays),
  };
  const buckets = splitRange(current.start, rangeDays, 6);

  function buildMetric(
    label: string,
    getValue: (range: DateRange) => number,
    format = (value: number) => value.toLocaleString()
  ): InsightsSummaryMetric {
    const value = getValue(current);
    const delta = value - getValue(previous);
    return {
      deltaLabel:
        delta === 0
          ? "No change vs previous period"
          : `${delta > 0 ? "+" : ""}${delta.toLocaleString()} vs previous period`,
      label,
      trend: buckets.map(getValue),
      value: format(value),
    };
  }

  const getStatuses = (range: DateRange) =>
    habitStatuses.filter(({ periodEnd }) => isWithin(periodEnd, range));
  const countDays = (
    range: DateRange,
    matches: (summary: DailySummary) => boolean
  ) =>
    dailySummaries.filter(
      (summary) => isWithin(summary.date, range) && matches(summary)
    ).length;

  const currentStatuses = getStatuses(current);
  const currentRate = toRate(getTotals(currentStatuses));
  const previousRate = toRate(getTotals(getStatuses(previous)));

  return {
    habitLeaderboard: buildHabitLeaderboard(
      currentStatuses,
      splitRange(current.start, rangeDays, 8)
    ),
    isEmpty:
      currentStatuses.length === 0 &&
      !dailySummaries.some(({ date }) => isWithin(date, current)) &&
      !focusSessions.some(({ completedDate }) =>
        isWithin(completedDate, current)
      ),
    momentum: buildMomentum(
      currentRate,
      previousRate,
      streak.currentStreak,
      getRateTrend(currentStatuses, buckets)
    ),
    period: {
      currentEnd: current.end,
      currentStart: current.start,
      label: rangeDays === 365 ? "Last year" : `Last ${rangeDays} days`,
    },
    smartInsights: buildSmartInsights(
      currentStatuses,
      currentRate,
      previousRate,
      rangeDays
    ),
    summary: {
      completed: buildMetric(
        "Completed",
        (range) => getTotals(getStatuses(range)).completed
      ),
      focus: buildMetric(
        "Focus hours",
        (range) =>
          getFocusMinutes(
            focusSessions.filter(({ completedDate }) =>
              isWithin(completedDate, range)
            )
          ),
        formatFocusMinutes
      ),
      perfectDays: buildMetric("Perfect days", (range) =>
        countDays(range, ({ allCompleted }) => allCompleted)
      ),
      savedStreaks: buildMetric("Saved streaks", (range) =>
        countDays(range, ({ freezeUsed }) => freezeUsed)
      ),
    },
    weekdayRhythm: buildWeekdayRhythm(currentStatuses, timezone),
    weeklyCompletion: buildWeeklyCompletion(currentStatuses, current),
  };
}

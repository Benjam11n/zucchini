import type { HistoryStatus } from "@/renderer/shared/components/app/history-status/lib/history-status-ui";
import { getHistoryDailyCounts } from "@/renderer/shared/history/history-daily-counts";
import { getActivityStatus } from "@/renderer/shared/history/history-summary";
import { addDays, endOfWeek, startOfWeek } from "@/shared/domain/date-key";
import type { HistorySummaryDay } from "@/shared/domain/history";

export type ContributionIntensity = 0 | 1 | 2 | 3 | 4;

export interface ContributionCell {
  completedCount: number;
  date: string;
  intensity: ContributionIntensity;
  isToday: boolean;
  status: HistoryStatus;
  totalCount: number;
}

/** The cells of a year padded to whole weeks, in date order. */
export function buildContributionCells(
  history: HistorySummaryDay[],
  year: number,
  todayDate: string
): ContributionCell[] {
  const dayByDate = new Map(history.map((day) => [day.date, day]));
  const maxCompletedCount = Math.max(
    1,
    ...history.map((day) => getHistoryDailyCounts(day).completed)
  );
  const lastDate = endOfWeek(`${year}-12-31`);
  const cells: ContributionCell[] = [];

  for (
    let date = startOfWeek(`${year}-01-01`);
    date <= lastDate;
    date = addDays(date, 1)
  ) {
    const day = dayByDate.get(date);
    const isToday = date === todayDate;
    const { completed, total } = getHistoryDailyCounts(
      day ?? { categoryProgress: [] }
    );

    cells.push({
      completedCount: completed,
      date,
      intensity: Math.ceil(
        (completed / maxCompletedCount) * 4
      ) as ContributionIntensity,
      isToday,
      status: day ? getActivityStatus(day.summary, isToday) : "empty",
      totalCount: total,
    });
  }

  return cells;
}

const STATUS_DETAILS: Record<HistoryStatus, string> = {
  complete: "All daily habits completed",
  empty: "No tracked data",
  freeze: "Freeze used to preserve streak",
  "in-progress": "Still in progress",
  missed: "Day ended incomplete",
  rescheduled: "Unfinished habits moved",
  rest: "Rest day preserved streak",
  sick: "Sick day preserved streak",
};

export function describeContribution({
  completedCount,
  status,
  totalCount,
}: ContributionCell): { completion: string; detail: string } {
  return {
    completion:
      totalCount === 0
        ? "No daily habits tracked"
        : `${completedCount}/${totalCount} daily habits completed`,
    detail: STATUS_DETAILS[status],
  };
}

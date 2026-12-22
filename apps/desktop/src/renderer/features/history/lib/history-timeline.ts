import { getHistoryDailyCounts } from "@/renderer/shared/history/history-daily-counts";
import type { HistorySummaryDay } from "@/shared/domain/history";

export function getDailyCompletionPercent(day: HistorySummaryDay): number {
  const { completed, total } = getHistoryDailyCounts(day);

  if (total === 0) {
    return day.summary.allCompleted ? 100 : 0;
  }

  return Math.round((completed / total) * 100);
}

export function formatFocusMinutes(minutes: number): string {
  const hours = Math.floor(minutes / 60);
  const remainingMinutes = minutes % 60;

  if (hours === 0) {
    return `${remainingMinutes}m`;
  }

  return `${hours}h ${String(remainingMinutes).padStart(2, "0")}m`;
}

export function getHistoryMonthStats(days: HistorySummaryDay[]) {
  const totalCompletion = days.reduce(
    (total, day) => total + getDailyCompletionPercent(day),
    0
  );
  const [bestDay = null] = days.toSorted(
    (left, right) =>
      getDailyCompletionPercent(right) - getDailyCompletionPercent(left) ||
      right.focusMinutes - left.focusMinutes
  );

  return {
    averageCompletion: Math.round(totalCompletion / (days.length || 1)),
    bestDay,
    perfectDays: days.filter((day) => day.summary.allCompleted).length,
    totalFocusMinutes: days.reduce((total, day) => total + day.focusMinutes, 0),
  };
}

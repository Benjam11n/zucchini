import { getHistoryDailyCounts } from "@/renderer/shared/history/history-daily-counts";
import { addDays, startOfMonth, startOfWeek } from "@/shared/domain/date-key";
import type { HistorySummaryDay } from "@/shared/domain/history";

export interface DayCompletion {
  completed: number;
  date: string;
  total: number;
}

type ProgressDay = Pick<HistorySummaryDay, "categoryProgress" | "date">;

function getCompletions(
  history: ProgressDay[],
  startDate: string,
  dayCount: number
): DayCompletion[] {
  const historyByDate = new Map(history.map((day) => [day.date, day]));

  return Array.from({ length: dayCount }, (_, index) => {
    const date = addDays(startDate, index);
    return {
      date,
      ...getHistoryDailyCounts(
        historyByDate.get(date) ?? { categoryProgress: [] }
      ),
    };
  });
}

export function getWeekCompletions(
  history: ProgressDay[],
  todayDate: string
): DayCompletion[] {
  return getCompletions(history, startOfWeek(todayDate), 7);
}

export function getMonthToDateCompletions(
  history: ProgressDay[],
  todayDate: string
): DayCompletion[] {
  return getCompletions(
    history,
    startOfMonth(todayDate),
    Number(todayDate.slice(-2))
  );
}

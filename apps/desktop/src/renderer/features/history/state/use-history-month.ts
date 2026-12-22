import { useHistoryStore } from "@/renderer/features/history/state/history-store";
import { useWeeklyReviewStore } from "@/renderer/features/weekly-review/state/weekly-review-store";
import type { HistorySummaryDay } from "@/shared/domain/history";

/** The month on screen: the picked one, or the one of the open review. */
export function useHistoryMonth(): {
  days: HistorySummaryDay[];
  month: string;
  selectedDay: HistorySummaryDay | undefined;
} {
  const { historyByYear, mode, selection } = useHistoryStore();
  const reviewStart = useWeeklyReviewStore((store) => store.review?.weekStart);
  const date = (mode === "review" && reviewStart) || selection;
  const month = date.slice(0, 7);
  const days = (historyByYear[Number(date.slice(0, 4))] ?? []).filter((day) =>
    day.date.startsWith(month)
  );

  return {
    days,
    month,
    selectedDay: days.find((day) => day.date === date) ?? days[0],
  };
}

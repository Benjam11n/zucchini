import type { HistorySummaryDay } from "@/shared/domain/history";

export function getHistoryDailyCounts({
  categoryProgress,
}: Pick<HistorySummaryDay, "categoryProgress">): {
  completed: number;
  total: number;
} {
  let completed = 0;
  let total = 0;

  for (const category of categoryProgress) {
    completed += category.completed;
    total += category.total;
  }

  return { completed, total };
}

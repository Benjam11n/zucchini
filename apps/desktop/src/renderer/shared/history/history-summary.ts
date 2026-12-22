import type { HistoryStatus } from "@/renderer/shared/components/app/history-status/lib/history-status-ui";
import type { DailySummary } from "@/shared/domain/streak";

export function getActivityStatus(
  summary: DailySummary,
  isToday = false
): HistoryStatus {
  if (summary.dayStatus) {
    return summary.dayStatus;
  }
  if (summary.freezeUsed) {
    return "freeze";
  }
  if (summary.allCompleted) {
    return "complete";
  }
  return isToday ? "in-progress" : "missed";
}

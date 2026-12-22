import type { HistorySummaryDay } from "@/shared/domain/history";

import {
  formatFocusMinutes,
  getDailyCompletionPercent,
  getHistoryMonthStats,
} from "./history-timeline";

function historyDay(
  date: string,
  completed: number,
  total: number,
  focusMinutes = 0
): HistorySummaryDay {
  return {
    categoryProgress: [
      { category: "fitness", completed, progress: completed / total, total },
    ],
    date,
    focusMinutes,
    summary: {
      allCompleted: completed === total,
      completedAt: null,
      date,
      dayStatus: null,
      freezeUsed: false,
      streakCountAfterDay: 0,
    },
  };
}

describe("history timeline helpers", () => {
  it("calculates daily completion", () => {
    expect(getDailyCompletionPercent(historyDay("2026-03-10", 1, 2))).toBe(50);
  });

  it("builds month stats from completion and focus totals", () => {
    const stats = getHistoryMonthStats([
      historyDay("2026-03-10", 2, 2, 60),
      historyDay("2026-03-11", 1, 2, 30),
    ]);

    expect(stats.averageCompletion).toBe(75);
    expect(stats.perfectDays).toBe(1);
    expect(stats.totalFocusMinutes).toBe(90);
    expect(stats.bestDay?.date).toBe("2026-03-10");
  });

  it("formats focus minutes", () => {
    expect(formatFocusMinutes(7)).toBe("7m");
    expect(formatFocusMinutes(67)).toBe("1h 07m");
  });
});

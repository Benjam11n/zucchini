// @vitest-environment jsdom

import { fireEvent, render, screen } from "@testing-library/react";

import type { HistorySummaryDay } from "@/shared/domain/history";
import type { TodayState } from "@/shared/read-models/today-state";
import { createTestHabit } from "@/test/fixtures/habit";
import { createTestTodayState } from "@/test/fixtures/today-state";

import { TodaySidebar } from "./today-sidebar";

function createTodayState(overrides: Partial<TodayState> = {}): TodayState {
  return createTestTodayState({
    date: "2026-03-13",
    habits: [
      createTestHabit({ completed: true, completedCount: 1, id: 1 }),
      createTestHabit({ category: "fitness", id: 2 }),
    ],
    streak: {
      availableFreezes: 1,
      bestStreak: 5,
      currentStreak: 3,
      lastEvaluatedDate: "2026-03-12",
    },
    ...overrides,
  });
}

function historyDay(
  date: string,
  completed: number,
  total: number
): HistorySummaryDay {
  return {
    categoryProgress: [
      {
        category: "productivity",
        completed,
        progress: total === 0 ? 0 : completed / total,
        total,
      },
    ],
    date,
    focusMinutes: 0,
    summary: {
      allCompleted: completed === total && total > 0,
      completedAt:
        completed === total && total > 0 ? `${date}T12:00:00.000Z` : null,
      date,
      dayStatus: null,
      freezeUsed: false,
      streakCountAfterDay: completed,
    },
  };
}

function renderSidebar(state: TodayState, history: HistorySummaryDay[] = []) {
  const onCommand = vi.fn().mockResolvedValue(true);
  render(
    <TodaySidebar history={history} onCommand={onCommand} state={state} />
  );
  return onCommand;
}

describe("TodaySidebar", () => {
  it("summarizes today's progress, streak, and month-to-date consistency", () => {
    renderSidebar(createTodayState(), [
      historyDay("2026-03-10", 1, 1),
      historyDay("2026-03-11", 0, 1),
      historyDay("2026-03-12", 1, 1),
    ]);

    expect(screen.getByText("1 of 2 complete")).toBeInTheDocument();
    expect(screen.getByText("3")).toBeInTheDocument();
    expect(screen.getByText("Best: 5 days")).toBeInTheDocument();
    expect(screen.getByText("15%")).toBeInTheDocument();
    expect(screen.getByText("2 of 13 days")).toBeInTheDocument();
  });

  it("shows and clears the day status", () => {
    const onCommand = renderSidebar(createTodayState({ dayStatus: "sick" }));
    expect(screen.getByText("Streak preserved.")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Clear day status" }));

    expect(onCommand).toHaveBeenCalledWith({
      payload: { kind: null },
      type: "today.setDayStatus",
    });
  });
});

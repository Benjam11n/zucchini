// @vitest-environment jsdom

import { fireEvent, render, screen, waitFor } from "@testing-library/react";

import { useHistoryStore } from "@/renderer/features/history/state/history-store";
import type { HistorySummaryDay } from "@/shared/domain/history";
import { installMockDesktopApi } from "@/test/fixtures/desktop-api-mock";

import { HistoryPage } from "./history-page";

function createDay(
  date: string,
  summary: Partial<HistorySummaryDay["summary"]> = {}
): HistorySummaryDay {
  return {
    categoryProgress: [],
    date,
    focusMinutes: 0,
    summary: {
      allCompleted: false,
      completedAt: null,
      date,
      dayStatus: null,
      freezeUsed: false,
      streakCountAfterDay: 0,
      ...summary,
    },
  };
}

const click = (name: RegExp | string) =>
  fireEvent.click(screen.getByRole("button", { name }));

describe("history page", () => {
  const getYear = vi.fn(({ payload }: { payload: { year: number } }) =>
    payload.year === 2026
      ? [
          createDay("2026-03-10", { allCompleted: true }),
          createDay("2026-03-09", { dayStatus: "sick" }),
          createDay("2026-02-14"),
        ]
      : []
  );

  beforeEach(async () => {
    getYear.mockClear();
    window.matchMedia = vi.fn().mockReturnValue({
      addEventListener: vi.fn(),
      matches: false,
      removeEventListener: vi.fn(),
    });
    useHistoryStore.setState({
      ...useHistoryStore.getInitialState(),
      selection: "2026-03-10",
    });
    installMockDesktopApi({
      queries: {
        "history.summaryYear": getYear,
        "history.years": () => [2026, 2025],
        "weeklyReview.overview": () => ({
          availableWeeks: [],
          latestReview: null,
          trend: [],
        }),
      },
    });
    render(<HistoryPage todayDate="2026-03-10" />);
    await screen.findByText("2 tracked days");
  });

  it("lists the days of the month with their status", () => {
    expect(screen.getByText("Completed")).toBeInTheDocument();
    expect(screen.getByText("Sick day")).toBeInTheDocument();
  });

  it("moves between months and keeps the graph of the year", () => {
    click("Show previous month");

    expect(
      screen.getByRole("heading", { name: "February 2026" })
    ).toBeInTheDocument();
    expect(screen.getByText("1 tracked days")).toBeInTheDocument();
    expect(getYear).toHaveBeenCalledOnce();
  });

  it("selects a day from the graph", () => {
    click(/^Select .*Mar 9/u);

    expect(useHistoryStore.getState().selection).toBe("2026-03-09");
  });

  it("loads another year", async () => {
    fireEvent.pointerDown(screen.getByRole("button", { name: "2026" }));
    fireEvent.click(screen.getByRole("menuitem", { name: "2025" }));

    await waitFor(() =>
      expect(getYear).toHaveBeenLastCalledWith({
        payload: { year: 2025 },
        type: "history.summaryYear",
      })
    );
  });

  it("switches to the weekly review", async () => {
    fireEvent.mouseDown(screen.getByRole("tab", { name: "Review" }));

    await expect(
      screen.findByText("Not enough history yet")
    ).resolves.toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Show previous month" })
    ).not.toBeInTheDocument();
  });
});

// @vitest-environment jsdom

import { render, screen } from "@testing-library/react";

import type { WeeklyReview } from "@/shared/domain/weekly-review";

import { WeeklyReviewDailyCadenceChart } from "./weekly-review-daily-cadence-chart";

function createReview(overrides: Partial<WeeklyReview> = {}): WeeklyReview {
  return {
    completedDays: 2,
    completionRate: 67,
    dailyCadence: [
      {
        completedHabitCount: 3,
        completionRate: 60,
        date: "2026-03-02",
        label: "Monday",
        shortLabel: "Mon",
        status: "complete",
      },
      {
        completedHabitCount: 0,
        completionRate: null,
        date: "2026-03-03",
        label: "Tuesday",
        shortLabel: "Tue",
        status: "rest",
      },
      {
        completedHabitCount: 1,
        completionRate: 25,
        date: "2026-03-04",
        label: "Wednesday",
        shortLabel: "Wed",
        status: "missed",
      },
    ],
    endingStreak: 1,
    focusMinutes: 120,
    freezeDays: 0,
    habitHeatmapRows: [],
    habitMetrics: [],
    label: "Mar 2-8",
    mostMissedHabits: [],
    restDays: 1,
    sickDays: 0,
    trackedDays: 3,
    weekEnd: "2026-03-08",
    weekStart: "2026-03-02",
    ...overrides,
  };
}

describe("WeeklyReviewDailyCadenceChart", () => {
  it("describes each day", () => {
    render(<WeeklyReviewDailyCadenceChart review={createReview()} />);

    expect(screen.getByLabelText("Monday: 60% completion")).toBeInTheDocument();
    expect(
      screen.getByLabelText("Tuesday: no tracked habits")
    ).toBeInTheDocument();
  });
});

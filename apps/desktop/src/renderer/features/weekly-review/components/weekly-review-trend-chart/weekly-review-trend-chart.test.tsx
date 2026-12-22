// @vitest-environment jsdom

import { render, screen } from "@testing-library/react";

import { WeeklyReviewTrendChart } from "./weekly-review-trend-chart";

describe("WeeklyReviewTrendChart", () => {
  it("describes each week", () => {
    render(
      <WeeklyReviewTrendChart
        trend={[
          {
            completionRate: 73,
            focusMinutes: 37,
            label: "Mar 2 - Mar 8",
            weekStart: "2026-03-02",
          },
        ]}
      />
    );

    expect(
      screen.getByLabelText("Mar 2 - Mar 8: 73% completion, 37 focus minutes")
    ).toBeInTheDocument();
    expect(screen.getByText("Mar 2")).toBeInTheDocument();
  });

  it("renders without any week", () => {
    render(<WeeklyReviewTrendChart trend={[]} />);

    expect(screen.getByText("Trend line")).toBeInTheDocument();
  });
});

import type { HistorySummaryDay } from "@/shared/domain/history";

import {
  buildContributionCells,
  describeContribution,
} from "./history-contributions";

function createDay(
  date: string,
  completed: number,
  summary: Partial<HistorySummaryDay["summary"]> = {}
): HistorySummaryDay {
  return {
    categoryProgress: [
      { category: "fitness", completed, progress: completed / 2, total: 2 },
    ],
    date,
    focusMinutes: 0,
    summary: {
      allCompleted: completed === 2,
      completedAt: null,
      date,
      dayStatus: null,
      freezeUsed: false,
      streakCountAfterDay: 0,
      ...summary,
    },
  };
}

describe("history contributions", () => {
  const cells = buildContributionCells(
    [
      createDay("2026-03-02", 2),
      createDay("2026-03-03", 1, { freezeUsed: true }),
      createDay("2026-03-04", 0),
    ],
    2026,
    "2026-03-04"
  );
  const getCell = (date: string) => cells.find((cell) => cell.date === date);

  it("pads the year to whole weeks", () => {
    expect(cells.length % 7).toBe(0);
    expect(cells[0]).toMatchObject({ date: "2025-12-28", status: "empty" });
    expect(cells.at(-1)).toMatchObject({ date: "2027-01-02", isToday: false });
  });

  it("derives intensity and status for each day", () => {
    expect(getCell("2026-03-02")).toMatchObject({
      intensity: 4,
      status: "complete",
    });
    expect(getCell("2026-03-03")).toMatchObject({
      intensity: 2,
      status: "freeze",
    });
    expect(getCell("2026-03-04")).toMatchObject({
      intensity: 0,
      isToday: true,
      status: "in-progress",
    });
  });

  it("describes a day", () => {
    expect(
      describeContribution(getCell("2026-03-03") as (typeof cells)[number])
    ).toEqual({
      completion: "1/2 daily habits completed",
      detail: "Freeze used to preserve streak",
    });
  });
});

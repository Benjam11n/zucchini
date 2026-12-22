import {
  getMonthToDateCompletions,
  getWeekCompletions,
} from "./today-sidebar-metrics";

const history = [
  {
    categoryProgress: [
      {
        category: "fitness" as const,
        completed: 1,
        progress: 0.5,
        total: 2,
      },
    ],
    date: "2026-03-09",
  },
];

describe("today sidebar metrics", () => {
  it("fills the Sunday to Saturday week around today", () => {
    const week = getWeekCompletions(history, "2026-03-10");

    expect(week.map(({ date }) => date)).toEqual([
      "2026-03-08",
      "2026-03-09",
      "2026-03-10",
      "2026-03-11",
      "2026-03-12",
      "2026-03-13",
      "2026-03-14",
    ]);
    expect(week[1]).toMatchObject({ completed: 1, total: 2 });
    expect(week[2]).toMatchObject({ completed: 0, total: 0 });
  });

  it("covers the month up to today", () => {
    expect(getMonthToDateCompletions(history, "2026-03-10")).toHaveLength(10);
    expect(getMonthToDateCompletions(history, "2026-03-01")).toHaveLength(1);
  });
});

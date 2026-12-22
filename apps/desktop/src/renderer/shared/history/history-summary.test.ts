import type { DailySummary } from "@/shared/domain/streak";

import { getActivityStatus } from "./history-summary";

const summary: DailySummary = {
  allCompleted: false,
  completedAt: null,
  date: "2026-03-02",
  dayStatus: null,
  freezeUsed: false,
  streakCountAfterDay: 0,
};

describe(getActivityStatus, () => {
  it.each([
    ["complete", { allCompleted: true }, false],
    ["freeze", { freezeUsed: true }, false],
    ["sick", { dayStatus: "sick" }, false],
    ["in-progress", {}, true],
    ["missed", {}, false],
  ] as const)("returns %s", (status, patch, isToday) => {
    expect(getActivityStatus({ ...summary, ...patch }, isToday)).toBe(status);
  });
});

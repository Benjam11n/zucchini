import { isHabitActiveOnDate } from "./habit";

const everyDay = { frequency: "daily", selectedWeekdays: null } as const;

describe("isHabitActiveOnDate()", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("is inactive from the pause date until the resume date", () => {
    vi.stubEnv("TZ", "UTC");
    const pausePeriods = [
      {
        pausedAt: "2026-03-08T09:00:00.000Z",
        resumedAt: "2026-03-10T09:00:00.000Z",
      },
    ];

    expect(
      ["2026-03-07", "2026-03-08", "2026-03-09", "2026-03-10"].map((date) =>
        isHabitActiveOnDate(everyDay, date, pausePeriods)
      )
    ).toStrictEqual([true, false, false, true]);
  });

  it("uses the local date of a pause that has not ended", () => {
    vi.stubEnv("TZ", "Asia/Singapore");
    const pausePeriods = [
      { pausedAt: "2026-03-07T16:30:00.000Z", resumedAt: null },
    ];

    expect(isHabitActiveOnDate(everyDay, "2026-03-07", pausePeriods)).toBe(
      true
    );
    expect(isHabitActiveOnDate(everyDay, "2026-03-08", pausePeriods)).toBe(
      false
    );
  });

  it("limits daily habits to their selected weekdays", () => {
    const mondays = {
      frequency: "daily" as const,
      selectedWeekdays: [1 as const],
    };

    expect(isHabitActiveOnDate(mondays, "2026-03-09", [])).toBe(true);
    expect(isHabitActiveOnDate(mondays, "2026-03-10", [])).toBe(false);
  });
});

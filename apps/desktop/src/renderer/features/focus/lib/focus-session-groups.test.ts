import type { FocusSession } from "@/shared/domain/focus-session";

import { buildFocusRuns } from "./focus-session-groups";
import {
  createIdleFocusTimerState,
  createRunningFocusTimerState,
} from "./focus-timer-state";

const at = (time: string) => `2026-03-13T${time}:00.000Z`;

function createSession(
  start: string,
  end: string,
  overrides: Partial<FocusSession> = {}
): FocusSession {
  return {
    completedAt: at(end),
    completedDate: "2026-03-13",
    durationSeconds: (Date.parse(at(end)) - Date.parse(at(start))) / 1000,
    entryKind: "completed",
    id: Date.parse(at(start)),
    startedAt: at(start),
    timerSessionId: "run-1",
    ...overrides,
  };
}

const getSegments = (...args: Parameters<typeof buildFocusRuns>) =>
  buildFocusRuns(...args)[0]?.segments.map(
    ({ durationMinutes, kind, startOffsetMinutes }) => [
      kind,
      startOffsetMinutes,
      durationMinutes,
    ]
  );

describe("buildFocusRuns()", () => {
  it("groups sessions by timer run, newest run first", () => {
    const runs = buildFocusRuns([
      createSession("09:00", "09:25"),
      createSession("09:30", "09:55", { timerSessionId: "run-2" }),
      createSession("11:00", "11:25", { timerSessionId: "run-2" }),
    ]);

    expect(runs.map(({ id }) => id)).toEqual(["run-2", "run-1"]);
    expect(runs[0]).toMatchObject({ completedCount: 2, spanMinutes: 115 });
  });

  it("derives breaks and a partial ending", () => {
    const sessions = [
      createSession("10:45", "10:57", { entryKind: "partial" }),
      createSession("09:50", "10:15"),
      createSession("09:00", "09:25"),
    ];

    expect(getSegments(sessions)).toEqual([
      ["focus", 0, 25],
      ["break", 25, 25],
      ["focus", 50, 25],
      ["break", 75, 30],
      ["partial", 105, 12],
    ]);
    expect(buildFocusRuns(sessions)[0]).toMatchObject({
      breakCount: 2,
      completedCount: 2,
      hasPartialEntry: true,
      spanMinutes: 117,
    });
  });

  it("shows paused time", () => {
    expect(
      getSegments([createSession("09:00", "09:35", { durationSeconds: 1500 })])
    ).toEqual([
      ["focus", 0, 25],
      ["pause", 25, 10],
    ]);
  });

  it("shows a break before the next session is saved", () => {
    const nextFocus = createRunningFocusTimerState(
      new Date(at("09:30")),
      1_500_000,
      1,
      "run-1"
    );

    expect(getSegments([createSession("09:00", "09:25")], nextFocus)).toEqual([
      ["focus", 0, 25],
      ["break", 25, 5],
    ]);
  });

  it("keeps the last long break once the timer is idle", () => {
    const idle = createIdleFocusTimerState(
      new Date(at("09:40")),
      1_500_000,
      0,
      {
        completedAt: at("09:40"),
        timerSessionId: "run-1",
        variant: "long",
      }
    );

    expect(getSegments([createSession("09:00", "09:25")], idle)).toEqual([
      ["focus", 0, 25],
      ["break", 25, 15],
    ]);
  });
});

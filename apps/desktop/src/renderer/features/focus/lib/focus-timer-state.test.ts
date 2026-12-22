import {
  createPartialFocusSessionInput,
  createRunningBreakTimerState,
  createRunningFocusTimerState,
  pauseFocusTimerState,
  resumeFocusTimerState,
} from "./focus-timer-state";

const MINUTE_MS = 60_000;
const at = (time: string) => new Date(`2026-03-08T${time}:00.000Z`);
const running = createRunningFocusTimerState(at("09:00"), 25 * MINUTE_MS);

describe("focus timer state", () => {
  it("keeps the remaining time across a pause", () => {
    const paused = pauseFocusTimerState(running, at("09:10"));
    expect(paused).toMatchObject({
      endsAt: null,
      remainingMs: 15 * MINUTE_MS,
      status: "paused",
    });

    expect(resumeFocusTimerState(paused, at("09:12"))).toMatchObject({
      endsAt: "2026-03-08T09:27:00.000Z",
      status: "running",
    });
  });

  it("records only the focused time of an interrupted block", () => {
    const paused = pauseFocusTimerState(running, at("09:10"));

    expect(createPartialFocusSessionInput(paused, at("09:30"))).toMatchObject({
      completedAt: "2026-03-08T09:30:00.000Z",
      durationSeconds: 600,
      entryKind: "partial",
    });
  });

  it("records nothing for a break or a block that just started", () => {
    const runningBreak = createRunningBreakTimerState({
      breakDurationMs: 5 * MINUTE_MS,
      breakVariant: "short",
      completedFocusCycles: 1,
      focusDurationMs: 25 * MINUTE_MS,
      now: at("09:00"),
      timerSessionId: "run-1",
    });

    expect(
      createPartialFocusSessionInput(runningBreak, at("09:03"))
    ).toBeNull();
    expect(createPartialFocusSessionInput(running, at("09:00"))).toBeNull();
  });
});

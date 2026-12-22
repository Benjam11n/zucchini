import {
  createRunningBreakTimerState,
  createRunningFocusTimerState,
} from "@/renderer/features/focus/lib/focus-timer-state";
import { resolveFocusTimerTick } from "@/renderer/features/focus/lib/focus-timer-tick";
import { createDefaultPomodoroTimerSettings } from "@/shared/domain/settings";

const START = new Date("2026-03-08T09:00:00.000Z");
const END = new Date("2026-03-08T09:25:00.000Z");
const MINUTE_MS = 60_000;
const settings = {
  ...createDefaultPomodoroTimerSettings(),
  focusCyclesBeforeLongBreak: 4,
  focusDefaultDurationSeconds: 30 * 60,
  focusLongBreakSeconds: 15 * 60,
  focusShortBreakSeconds: 5 * 60,
};

const createFocus = (completedFocusCycles: number) =>
  createRunningFocusTimerState(
    START,
    25 * MINUTE_MS,
    completedFocusCycles,
    "run-1"
  );
const createBreak = (breakVariant: "long" | "short") =>
  createRunningBreakTimerState({
    breakDurationMs: 25 * MINUTE_MS,
    breakVariant,
    completedFocusCycles: 2,
    focusDurationMs: 25 * MINUTE_MS,
    now: START,
    timerSessionId: "run-1",
  });

describe("resolveFocusTimerTick()", () => {
  it("does nothing before the end", () => {
    expect(resolveFocusTimerTick(createFocus(0), settings, START)).toBeNull();
  });

  it("records a focus block and starts a short break", () => {
    const focus = createFocus(0);

    expect(resolveFocusTimerTick(focus, settings, END)).toMatchObject({
      completedCycle: {
        id: focus.cycleId,
        session: {
          completedAt: END.toISOString(),
          durationSeconds: 1500,
          entryKind: "completed",
          timerSessionId: "run-1",
        },
      },
      nextState: {
        breakVariant: "short",
        completedFocusCycles: 1,
        remainingMs: 5 * MINUTE_MS,
        status: "running",
        timerSessionId: "run-1",
      },
    });
  });

  it("starts a long break after the last cycle", () => {
    expect(resolveFocusTimerTick(createFocus(3), settings, END)).toMatchObject({
      nextState: {
        breakVariant: "long",
        completedFocusCycles: 4,
        remainingMs: 15 * MINUTE_MS,
      },
    });
  });

  it("starts the next focus block after a short break", () => {
    expect(
      resolveFocusTimerTick(createBreak("short"), settings, END)?.nextState
    ).toMatchObject({
      completedFocusCycles: 2,
      phase: "focus",
      remainingMs: 30 * MINUTE_MS,
      status: "running",
      timerSessionId: "run-1",
    });
  });

  it("ends the set after a long break", () => {
    expect(
      resolveFocusTimerTick(createBreak("long"), settings, END)?.nextState
    ).toMatchObject({
      completedFocusCycles: 0,
      lastCompletedBreak: {
        completedAt: END.toISOString(),
        timerSessionId: "run-1",
        variant: "long",
      },
      phase: "focus",
      status: "idle",
      timerSessionId: null,
    });
  });
});

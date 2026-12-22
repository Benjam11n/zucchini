import {
  createRunningBreakTimerState,
  finishBreakFocusTimerState,
  getFocusDurationMs,
} from "@/renderer/features/focus/lib/focus-timer-state";
import { toDateKey } from "@/shared/domain/date-key";
import type { CreateFocusSessionInput } from "@/shared/domain/focus-session";
import type { PersistedFocusTimerState } from "@/shared/domain/focus-timer";
import type { PomodoroTimerSettings } from "@/shared/domain/settings";

interface FocusTimerTransition {
  /** Set when a focus block ended. */
  completedCycle?: { id: string; session: CreateFocusSessionInput };
  nextState: PersistedFocusTimerState;
  notification: { body: string; title: string };
}

/** Returns what follows once the running phase is over, or null before that. */
export function resolveFocusTimerTick(
  timerState: PersistedFocusTimerState,
  settings: PomodoroTimerSettings,
  now: Date
): FocusTimerTransition | null {
  const { cycleId, endsAt, focusDurationMs, startedAt, timerSessionId } =
    timerState;

  if (
    timerState.status !== "running" ||
    !endsAt ||
    Date.parse(endsAt) > now.getTime()
  ) {
    return null;
  }

  if (timerState.phase === "break") {
    const isLongBreak = timerState.breakVariant === "long";
    const nextState = finishBreakFocusTimerState(
      timerState,
      getFocusDurationMs(settings),
      now
    );

    return {
      nextState:
        isLongBreak && timerSessionId
          ? {
              ...nextState,
              lastCompletedBreak: {
                completedAt: now.toISOString(),
                timerSessionId,
                variant: "long",
              },
            }
          : nextState,
      notification: isLongBreak
        ? { body: "Pomodoro set finished.", title: "Long break complete" }
        : { body: "Back to focused work.", title: "Break complete" },
    };
  }

  if (!cycleId || !startedAt || !timerSessionId) {
    return null;
  }

  const completedFocusCycles = timerState.completedFocusCycles + 1;
  const isLongBreak =
    completedFocusCycles >= settings.focusCyclesBeforeLongBreak;

  return {
    completedCycle: {
      id: cycleId,
      session: {
        completedAt: endsAt,
        completedDate: toDateKey(new Date(endsAt)),
        durationSeconds: focusDurationMs / 1000,
        entryKind: "completed",
        startedAt,
        timerSessionId,
      },
    },
    nextState: createRunningBreakTimerState({
      breakDurationMs:
        (isLongBreak
          ? settings.focusLongBreakSeconds
          : settings.focusShortBreakSeconds) * 1000,
      breakVariant: isLongBreak ? "long" : "short",
      completedFocusCycles,
      focusDurationMs,
      now,
      timerSessionId,
    }),
    notification: isLongBreak
      ? { body: "Time for a long break.", title: "Focus set complete" }
      : { body: "Time for a short break.", title: "Focus complete" },
  };
}

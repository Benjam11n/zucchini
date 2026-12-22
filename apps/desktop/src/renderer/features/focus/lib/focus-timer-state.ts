import { APP_CONFIG } from "@/shared/config/app-config";
import { toDateKey } from "@/shared/domain/date-key";
import { addMsIso, msUntil } from "@/shared/domain/date-time";
import type { CreateFocusSessionInput } from "@/shared/domain/focus-session";
import type {
  FocusBreakVariant,
  PersistedCompletedBreakState,
  PersistedFocusTimerState,
} from "@/shared/domain/focus-timer";
import type { PomodoroTimerSettings } from "@/shared/domain/settings";

const DEFAULT_FOCUS_DURATION_MS =
  APP_CONFIG.focus.defaultDurations.focusSeconds * 1000;

export function getFocusDurationMs({
  focusDefaultDurationSeconds,
}: Pick<PomodoroTimerSettings, "focusDefaultDurationSeconds">): number {
  return focusDefaultDurationSeconds * 1000;
}

export function createIdleFocusTimerState(
  now = new Date(),
  focusDurationMs = DEFAULT_FOCUS_DURATION_MS,
  completedFocusCycles = 0,
  lastCompletedBreak: PersistedCompletedBreakState | null = null
): PersistedFocusTimerState {
  return {
    breakVariant: null,
    completedFocusCycles,
    cycleId: null,
    endsAt: null,
    focusDurationMs,
    lastCompletedBreak,
    lastUpdatedAt: now.toISOString(),
    phase: "focus",
    remainingMs: focusDurationMs,
    startedAt: null,
    status: "idle",
    timerSessionId: null,
  };
}

export function createRunningFocusTimerState(
  now = new Date(),
  focusDurationMs = DEFAULT_FOCUS_DURATION_MS,
  completedFocusCycles = 0,
  timerSessionId: string | null = null
): PersistedFocusTimerState {
  return {
    breakVariant: null,
    completedFocusCycles,
    cycleId: crypto.randomUUID(),
    endsAt: addMsIso(now, focusDurationMs),
    focusDurationMs,
    lastCompletedBreak: null,
    lastUpdatedAt: now.toISOString(),
    phase: "focus",
    remainingMs: focusDurationMs,
    startedAt: now.toISOString(),
    status: "running",
    timerSessionId: timerSessionId ?? crypto.randomUUID(),
  };
}

export function createRunningBreakTimerState({
  breakDurationMs,
  breakVariant,
  completedFocusCycles,
  focusDurationMs,
  now = new Date(),
  timerSessionId,
}: {
  breakDurationMs: number;
  breakVariant: FocusBreakVariant;
  completedFocusCycles: number;
  focusDurationMs: number;
  now?: Date;
  timerSessionId: string | null;
}): PersistedFocusTimerState {
  return {
    breakVariant,
    completedFocusCycles,
    cycleId: null,
    endsAt: addMsIso(now, breakDurationMs),
    focusDurationMs,
    lastCompletedBreak: null,
    lastUpdatedAt: now.toISOString(),
    phase: "break",
    remainingMs: breakDurationMs,
    startedAt: null,
    status: "running",
    timerSessionId,
  };
}

export function getRemainingMs(
  { endsAt, remainingMs, status }: PersistedFocusTimerState,
  now: Date
): number {
  return status === "running" && endsAt ? msUntil(endsAt, now) : remainingMs;
}

export function pauseFocusTimerState(
  timerState: PersistedFocusTimerState,
  now = new Date()
): PersistedFocusTimerState {
  return {
    ...timerState,
    endsAt: null,
    lastUpdatedAt: now.toISOString(),
    remainingMs: getRemainingMs(timerState, now),
    status: "paused",
  };
}

export function resumeFocusTimerState(
  timerState: PersistedFocusTimerState,
  now = new Date()
): PersistedFocusTimerState {
  return {
    ...timerState,
    endsAt: addMsIso(now, timerState.remainingMs),
    lastUpdatedAt: now.toISOString(),
    status: "running",
  };
}

/** A long break ends the set. A short one leads into the next focus block. */
export function finishBreakFocusTimerState(
  timerState: PersistedFocusTimerState,
  focusDurationMs: number,
  now = new Date()
): PersistedFocusTimerState {
  return timerState.breakVariant === "long"
    ? createIdleFocusTimerState(now, focusDurationMs)
    : createRunningFocusTimerState(
        now,
        focusDurationMs,
        timerState.completedFocusCycles,
        timerState.timerSessionId
      );
}

export function formatTimerLabel(remainingMs: number): string {
  const totalSeconds = Math.ceil(remainingMs / 1000);
  const minutes = String(Math.floor(totalSeconds / 60)).padStart(2, "0");
  const seconds = String(totalSeconds % 60).padStart(2, "0");

  return `${minutes}:${seconds}`;
}

/** The focus time to record when the timer is reset before it runs out. */
export function createPartialFocusSessionInput(
  timerState: PersistedFocusTimerState,
  now = new Date()
): CreateFocusSessionInput | null {
  const { focusDurationMs, phase, startedAt, timerSessionId } = timerState;
  const durationSeconds = Math.floor(
    (focusDurationMs - getRemainingMs(timerState, now)) / 1000
  );

  if (
    phase !== "focus" ||
    !startedAt ||
    !timerSessionId ||
    durationSeconds < 1
  ) {
    return null;
  }

  return {
    completedAt: now.toISOString(),
    completedDate: toDateKey(now),
    durationSeconds,
    entryKind: "partial",
    startedAt,
    timerSessionId,
  };
}

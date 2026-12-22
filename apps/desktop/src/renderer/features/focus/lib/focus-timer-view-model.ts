import type { PersistedFocusTimerState } from "@/shared/domain/focus-timer";

export function isFinalMinute({
  remainingMs,
  status,
}: PersistedFocusTimerState): boolean {
  return status === "running" && remainingMs <= 60_000;
}

export function getFocusTimerPhaseBadge(timerState: PersistedFocusTimerState): {
  label: string;
  variant: "default" | "destructive" | "secondary";
} {
  if (timerState.phase === "focus") {
    return { label: "Focus", variant: "default" };
  }
  if (isFinalMinute(timerState)) {
    return { label: "1 min left", variant: "destructive" };
  }
  return {
    label: timerState.breakVariant === "long" ? "Long break" : "Short break",
    variant: "secondary",
  };
}

export function getNextBreakVariant(
  { breakVariant, completedFocusCycles }: PersistedFocusTimerState,
  focusCyclesBeforeLongBreak: number
): "long" | "short" {
  return breakVariant === "long" ||
    completedFocusCycles + 1 >= focusCyclesBeforeLongBreak
    ? "long"
    : "short";
}

import { useEffect, useState } from "react";

import { getRemainingMs } from "@/renderer/features/focus/lib/focus-timer-state";
import { useFocusStore } from "@/renderer/features/focus/state/focus-store";
import type { PersistedFocusTimerState } from "@/shared/domain/focus-timer";

/** The timer state with a remaining time that counts down every second. */
export function useFocusTimerNow(): PersistedFocusTimerState {
  const timerState = useFocusStore((store) => store.timerState);
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    if (timerState.status !== "running") {
      return;
    }
    setNow(new Date());
    const interval = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(interval);
  }, [timerState.status, timerState.endsAt]);

  return { ...timerState, remainingMs: getRemainingMs(timerState, now) };
}

import { Pause, Play, RotateCcw, SkipForward } from "lucide-react";

import {
  resetFocusTimer,
  skipBreak,
  toggleFocusTimer,
} from "@/renderer/features/focus/state/focus-timer-actions";
import { Button } from "@/renderer/shared/components/ui/button";
import type { PersistedFocusTimerState } from "@/shared/domain/focus-timer";
import type { PomodoroTimerSettings } from "@/shared/domain/settings";

const BUTTON_CLASS_NAME = "h-11 min-w-36 px-6 text-base";

interface FocusTimerActionsProps {
  settings: PomodoroTimerSettings;
  timerState: PersistedFocusTimerState;
}

export function FocusTimerActions({
  settings,
  timerState: { breakVariant, phase, status },
}: FocusTimerActionsProps) {
  return (
    <div className="flex flex-wrap justify-center gap-2.5">
      {status === "running" ? (
        <Button
          className={BUTTON_CLASS_NAME}
          onClick={() => toggleFocusTimer(settings)}
          variant="secondary"
        >
          <Pause className="size-4" />
          Pause
        </Button>
      ) : (
        <Button
          className={BUTTON_CLASS_NAME}
          onClick={() => toggleFocusTimer(settings)}
        >
          <Play className="size-4" />
          {status === "paused" ? "Resume" : "Start"}
        </Button>
      )}

      {phase === "break" ? (
        <Button
          className={BUTTON_CLASS_NAME}
          onClick={() => skipBreak(settings)}
          variant="outline"
        >
          <SkipForward className="size-4" />
          Skip {breakVariant} break
        </Button>
      ) : null}

      {phase === "focus" && status !== "idle" ? (
        <Button
          className={BUTTON_CLASS_NAME}
          onClick={() => void resetFocusTimer(settings)}
          variant="outline"
        >
          <RotateCcw className="size-4" />
          Reset
        </Button>
      ) : null}
    </div>
  );
}

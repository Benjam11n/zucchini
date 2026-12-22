import {
  createIdleFocusTimerState,
  createPartialFocusSessionInput,
  createRunningFocusTimerState,
  finishBreakFocusTimerState,
  getFocusDurationMs,
  pauseFocusTimerState,
  resumeFocusTimerState,
} from "@/renderer/features/focus/lib/focus-timer-state";
import { resolveFocusTimerTick } from "@/renderer/features/focus/lib/focus-timer-tick";
import { useFocusStore } from "@/renderer/features/focus/state/focus-store";
import type { CreateFocusSessionInput } from "@/shared/domain/focus-session";
import type { PersistedFocusTimerState } from "@/shared/domain/focus-timer";
import type { PomodoroTimerSettings } from "@/shared/domain/settings";

export function showTimerState(timerState: PersistedFocusTimerState): void {
  const { timerState: previousState } = useFocusStore.getState();
  useFocusStore.setState({ timerState });

  if (
    previousState.status !== "running" &&
    timerState.status === "running" &&
    timerState.phase === "focus"
  ) {
    void window.desktop.showFocusWidget();
  }
}

/** Shows the state here and saves it, which also updates the other window. */
async function changeTimerState(
  timerState: PersistedFocusTimerState
): Promise<void> {
  showTimerState(timerState);
  await window.desktop.command({
    payload: timerState,
    type: "focusTimer.saveState",
  });
}

async function recordFocusSession(
  session: CreateFocusSessionInput
): Promise<void> {
  try {
    await window.desktop.command({
      payload: session,
      type: "focusSession.record",
    });
    useFocusStore.setState({ saveError: null });
  } catch {
    useFocusStore.setState({
      saveError:
        "Could not save that focus session. New sessions will keep working.",
    });
  }
}

export function toggleFocusTimer(settings: PomodoroTimerSettings): void {
  const { timerState } = useFocusStore.getState();
  const nextStates = {
    idle: () =>
      createRunningFocusTimerState(
        new Date(),
        getFocusDurationMs(settings),
        timerState.completedFocusCycles
      ),
    paused: () => resumeFocusTimerState(timerState),
    running: () => pauseFocusTimerState(timerState),
  };

  void changeTimerState(nextStates[timerState.status]());
}

export async function resetFocusTimer(
  settings: PomodoroTimerSettings
): Promise<void> {
  const partialSession = createPartialFocusSessionInput(
    useFocusStore.getState().timerState
  );

  await changeTimerState(
    createIdleFocusTimerState(new Date(), getFocusDurationMs(settings))
  );
  if (partialSession) {
    await recordFocusSession(partialSession);
  }
}

export function skipBreak(settings: PomodoroTimerSettings): void {
  void changeTimerState(
    finishBreakFocusTimerState(
      useFocusStore.getState().timerState,
      getFocusDurationMs(settings)
    )
  );
}

export async function advanceFocusTimer(
  settings: PomodoroTimerSettings
): Promise<void> {
  const transition = resolveFocusTimerTick(
    useFocusStore.getState().timerState,
    settings,
    new Date()
  );
  if (!transition) {
    return;
  }

  const { completedCycle, nextState, notification } = transition;
  await changeTimerState(nextState);

  if (
    completedCycle &&
    !(await window.desktop.claimFocusTimerCycleCompletion(completedCycle.id))
  ) {
    return;
  }

  await window.desktop.showNotification(notification.title, notification.body);
  if (completedCycle) {
    await recordFocusSession(completedCycle.session);
  }
}

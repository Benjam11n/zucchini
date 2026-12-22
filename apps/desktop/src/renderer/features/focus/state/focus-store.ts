import { create } from "zustand";

import { createIdleFocusTimerState } from "@/renderer/features/focus/lib/focus-timer-state";
import { getErrorMessage } from "@/renderer/shared/lib/error-message";
import type { FocusSession } from "@/shared/domain/focus-session";
import type { PersistedFocusTimerState } from "@/shared/domain/focus-timer";

const RECENT_SESSION_LIMIT = 30;

interface FocusStoreState {
  saveError: string | null;
  sessions: FocusSession[] | null;
  sessionsError: string | null;
  timerState: PersistedFocusTimerState;
}

export const useFocusStore = create<FocusStoreState>()(() => ({
  saveError: null,
  sessions: null,
  sessionsError: null,
  timerState: createIdleFocusTimerState(),
}));

export async function loadFocusSessions(): Promise<void> {
  try {
    const sessions = await window.desktop.query({
      payload: { limit: RECENT_SESSION_LIMIT },
      type: "focusSession.list",
    });
    useFocusStore.setState({ sessions, sessionsError: null });
  } catch (error) {
    useFocusStore.setState({ sessionsError: getErrorMessage(error) });
  }
}

export function addFocusSession(session: FocusSession): void {
  useFocusStore.setState(({ sessions }) => ({
    sessions: sessions && [session, ...sessions].slice(0, RECENT_SESSION_LIMIT),
  }));
}

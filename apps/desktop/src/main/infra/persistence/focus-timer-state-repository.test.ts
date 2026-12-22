import type { PersistedFocusTimerState } from "@/shared/domain/focus-timer";

import { SqliteAppRepository } from "./sqlite-app-repository";

function createRepository() {
  const app = new SqliteAppRepository({ databasePath: ":memory:" });
  app.initializeSchema();
  return app.focusTimerState;
}

describe("SqliteFocusTimerStateRepository", () => {
  it("returns null when no timer state row exists", () => {
    const repository = createRepository();

    expect(repository.getState()).toBeNull();
  });

  it("round-trips focus timer state through the repository", () => {
    const repository = createRepository();
    const state: PersistedFocusTimerState = {
      breakVariant: "long",
      completedFocusCycles: 2,
      cycleId: "cycle-roundtrip",
      endsAt: "2026-03-08T09:25:00.000Z",
      focusDurationMs: 1500 * 1000,
      lastCompletedBreak: {
        completedAt: "2026-03-08T09:20:00.000Z",
        timerSessionId: "timer-session-roundtrip",
        variant: "long",
      },
      lastUpdatedAt: "2026-03-08T09:10:00.000Z",
      phase: "break",
      remainingMs: 300 * 1000,
      startedAt: null,
      status: "running",
      timerSessionId: "timer-session-roundtrip",
    };

    expect(repository.saveState(state)).toStrictEqual(state);
    expect(repository.getState()).toStrictEqual(state);
  });
});

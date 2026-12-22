import { SqliteAppRepository } from "./sqlite-app-repository";

function createRepository() {
  const app = new SqliteAppRepository({ databasePath: ":memory:" });
  app.initializeSchema();
  return app.focusSessions;
}

function createInput(hour: number) {
  return {
    completedAt: `2026-03-08T${hour}:25:00.000Z`,
    completedDate: "2026-03-08",
    durationSeconds: 1500,
    entryKind: "completed" as const,
    startedAt: `2026-03-08T${hour}:00:00.000Z`,
    timerSessionId: `timer-session-${hour}`,
  };
}

describe("focus session repository", () => {
  it("lists the newest sessions first", () => {
    const repository = createRepository();
    repository.insertSession(createInput(10));
    repository.insertSession(createInput(12));
    repository.insertSession(createInput(11));

    expect(
      repository
        .listRecentSessions(2)
        .map(({ timerSessionId }) => timerSessionId)
    ).toStrictEqual(["timer-session-12", "timer-session-11"]);
  });

  it("returns the existing session instead of duplicating a timer completion", () => {
    const repository = createRepository();
    const firstSession = repository.insertSession(createInput(10));

    expect(repository.insertSession(createInput(10))).toStrictEqual(
      firstSession
    );
    expect(repository.listRecentSessions(10)).toHaveLength(1);
  });
});

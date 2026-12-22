// @vitest-environment jsdom

import { fireEvent, render, screen } from "@testing-library/react";
import { useState } from "react";

import {
  createIdleFocusTimerState,
  createRunningBreakTimerState,
} from "@/renderer/features/focus/lib/focus-timer-state";
import { useFocusStore } from "@/renderer/features/focus/state/focus-store";
import type { FocusSession } from "@/shared/domain/focus-session";
import { createDefaultAppSettings } from "@/shared/domain/settings";
import { installMockDesktopApi } from "@/test/fixtures/desktop-api-mock";

import { FocusPage } from "./focus-page";

function createSession(
  start: string,
  end: string,
  overrides: Partial<FocusSession> = {}
): FocusSession {
  return {
    completedAt: `2026-03-08T${end}:00.000Z`,
    completedDate: "2026-03-08",
    durationSeconds: 1500,
    entryKind: "completed",
    id: Number(start.replace(":", "")),
    startedAt: `2026-03-08T${start}:00.000Z`,
    timerSessionId: "run-1",
    ...overrides,
  };
}

function TestPage() {
  const [settings, setSettings] = useState(createDefaultAppSettings);

  return (
    <FocusPage
      fieldErrors={{}}
      onSettingsChange={setSettings}
      settings={settings}
      todayDate="2026-03-08"
    />
  );
}

async function renderPage(sessions: FocusSession[] = []) {
  installMockDesktopApi({
    commands: { "focusTimer.saveState": ({ payload }) => payload },
    queries: { "focusSession.list": () => sessions },
  });
  render(<TestPage />);
  await screen.findByText(/completed loops? today/u);
}

const click = (name: string) =>
  fireEvent.click(screen.getByRole("button", { name }));
const getTimer = () => useFocusStore.getState().timerState;

describe("focus page", () => {
  beforeEach(() => {
    useFocusStore.setState({
      ...useFocusStore.getInitialState(),
      timerState: createIdleFocusTimerState(),
    });
  });

  it("starts, pauses, resumes, and resets the timer", async () => {
    await renderPage();

    click("Start");
    expect(getTimer().status).toBe("running");
    click("Pause");
    expect(getTimer().status).toBe("paused");
    click("Resume");
    expect(getTimer().status).toBe("running");
    click("Reset");
    expect(getTimer().status).toBe("idle");
  });

  it("starts with a changed duration", async () => {
    await renderPage();
    const minutesInput = screen.getByLabelText("Focus minutes");

    fireEvent.change(minutesInput, { target: { value: "45" } });
    fireEvent.blur(minutesInput);
    click("Start");

    expect(getTimer().remainingMs).toBe(45 * 60 * 1000);
  });

  it("skips a break and stays in the same run", async () => {
    useFocusStore.setState({
      timerState: createRunningBreakTimerState({
        breakDurationMs: 60_000,
        breakVariant: "short",
        completedFocusCycles: 1,
        focusDurationMs: 1_500_000,
        timerSessionId: "run-1",
      }),
    });
    await renderPage();
    expect(screen.getByText("1 min left")).toBeInTheDocument();

    click("Skip short break");

    expect(getTimer()).toMatchObject({
      phase: "focus",
      status: "running",
      timerSessionId: "run-1",
    });
  });

  it("opens the pomodoro settings", async () => {
    await renderPage();

    click("Settings");

    expect(screen.getByLabelText("Default focus minutes")).toBeInTheDocument();
  });

  it("groups the sessions of a run", async () => {
    await renderPage([
      createSession("09:00", "09:25"),
      createSession("09:30", "09:55"),
      createSession("10:00", "10:20", {
        durationSeconds: 1200,
        entryKind: "partial",
      }),
    ]);

    await expect(
      screen.findByText("80 min session window")
    ).resolves.toBeInTheDocument();
    expect(screen.getByText("2 completed loops today")).toBeInTheDocument();
    expect(screen.getAllByText("70 focused minutes")).toHaveLength(2);
    expect(screen.getByText("Interrupted")).toBeInTheDocument();
    expect(screen.getAllByLabelText("5 minute break")).toHaveLength(2);

    click("Show details");
    expect(screen.getByText("Partial · 20 min")).toBeInTheDocument();
  });

  it("shows when there are no sessions", async () => {
    await renderPage();

    await expect(
      screen.findByText("No completed focus sessions yet.")
    ).resolves.toBeInTheDocument();
  });
});

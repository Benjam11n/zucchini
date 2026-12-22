// @vitest-environment jsdom

import { fireEvent, render, screen, waitFor } from "@testing-library/react";

import {
  createIdleFocusTimerState,
  createRunningBreakTimerState,
  createRunningFocusTimerState,
  pauseFocusTimerState,
} from "@/renderer/features/focus/lib/focus-timer-state";
import { useFocusStore } from "@/renderer/features/focus/state/focus-store";
import type { PersistedFocusTimerState } from "@/shared/domain/focus-timer";
import { installMockDesktopApi } from "@/test/fixtures/desktop-api-mock";
import { createTestTodayState } from "@/test/fixtures/today-state";

import { FocusWidget } from "./focus-widget";

const getTimer = () => useFocusStore.getState().timerState;

async function renderWidget(
  savedState: PersistedFocusTimerState | null = null
) {
  const recordSession = vi.fn();
  const getToday = vi.fn(() => createTestTodayState());
  useFocusStore.setState({ timerState: createIdleFocusTimerState() });
  installMockDesktopApi({
    commands: {
      "focusSession.record": recordSession,
      "focusTimer.saveState": ({ payload }) => payload,
    },
    queries: {
      "focusTimer.getState": () => savedState,
      "today.get": getToday,
    },
  });
  render(<FocusWidget />);
  await waitFor(() => {
    expect(getToday).toHaveBeenCalled();
    expect(getTimer().status).toBe(savedState?.status ?? "idle");
  });
  return recordSession;
}

const press = (code: string) => fireEvent.keyDown(window, { code });

describe("focus widget", () => {
  beforeEach(() => {
    vi.stubGlobal(
      "ResizeObserver",
      class {
        disconnect = vi.fn();
        observe = vi.fn();
      }
    );
    window.matchMedia = vi.fn().mockReturnValue({
      addEventListener: vi.fn(),
      matches: false,
      removeEventListener: vi.fn(),
    });
    window.close = vi.fn();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("follows the keyboard shortcuts", async () => {
    await renderWidget();

    press("Space");
    expect(getTimer().status).toBe("running");
    press("Space");
    expect(getTimer().status).toBe("paused");
    press("KeyR");
    expect(getTimer().status).toBe("idle");
  });

  it("records the focused time when it is reset", async () => {
    const startedAt = new Date(Date.now() - 600_000);
    const recordSession = await renderWidget(
      pauseFocusTimerState(createRunningFocusTimerState(startedAt, 1_500_000))
    );

    fireEvent.click(screen.getByRole("button", { name: "Reset timer" }));

    await waitFor(() =>
      expect(recordSession).toHaveBeenCalledWith(
        expect.objectContaining({
          payload: expect.objectContaining({
            durationSeconds: 600,
            entryKind: "partial",
          }),
        })
      )
    );
  });

  it("shows a break with its final minute and can skip it", async () => {
    await renderWidget(
      createRunningBreakTimerState({
        breakDurationMs: 60_000,
        breakVariant: "long",
        completedFocusCycles: 4,
        focusDurationMs: 1_500_000,
        timerSessionId: "run-1",
      })
    );
    expect(screen.getByText("long break")).toBeInTheDocument();
    expect(screen.getByText("01:00")).toHaveClass("text-amber-300");

    fireEvent.click(screen.getByRole("button", { name: "Skip long break" }));
    expect(getTimer().status).toBe("idle");
  });

  it("closes the window", async () => {
    await renderWidget();

    fireEvent.click(screen.getByRole("button", { name: "Close widget" }));

    expect(window.close).toHaveBeenCalledOnce();
  });
});

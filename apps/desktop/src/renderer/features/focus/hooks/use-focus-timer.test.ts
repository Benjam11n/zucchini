// @vitest-environment jsdom

import { act, renderHook } from "@testing-library/react";

import {
  createIdleFocusTimerState,
  createRunningFocusTimerState,
} from "@/renderer/features/focus/lib/focus-timer-state";
import { useFocusStore } from "@/renderer/features/focus/state/focus-store";
import type { FocusTimerActionRequest } from "@/shared/contracts/api/desktop-api";
import type { PersistedFocusTimerState } from "@/shared/domain/focus-timer";
import { createDefaultPomodoroTimerSettings } from "@/shared/domain/settings";
import { installMockDesktopApi } from "@/test/fixtures/desktop-api-mock";

import { useFocusTimer } from "./use-focus-timer";

const NOW = new Date("2026-03-08T09:00:00.000Z");
const settings = createDefaultPomodoroTimerSettings();

async function setup(
  savedState: PersistedFocusTimerState | null = null,
  { isLeader = true, pomodoroSettings = settings } = {}
) {
  const recordSession = vi.fn();
  const listeners: {
    action?: (request: FocusTimerActionRequest) => void;
    state?: (state: PersistedFocusTimerState) => void;
  } = {};
  const desktop = installMockDesktopApi({
    claimFocusTimerLeadership: vi.fn().mockResolvedValue(isLeader),
    commands: {
      "focusSession.record": recordSession,
      "focusTimer.saveState": ({ payload }) => payload,
    },
    onFocusTimerActionRequested: (listener) => {
      listeners.action = listener;
      return vi.fn();
    },
    onFocusTimerStateChanged: (listener) => {
      listeners.state = listener;
      return vi.fn();
    },
    queries: { "focusTimer.getState": () => savedState },
  });
  renderHook(() => useFocusTimer(pomodoroSettings));
  await act(() => vi.advanceTimersByTimeAsync(0));

  return { desktop, listeners, recordSession };
}

const getTimer = () => useFocusStore.getState().timerState;

describe("useFocusTimer()", () => {
  beforeEach(() => {
    vi.useFakeTimers({ now: NOW });
    useFocusStore.setState({ timerState: createIdleFocusTimerState() });
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("uses the default focus duration while idle", async () => {
    await setup(null, {
      pomodoroSettings: { ...settings, focusDefaultDurationSeconds: 1800 },
    });

    expect(getTimer()).toMatchObject({
      remainingMs: 1_800_000,
      status: "idle",
    });
  });

  it("restores a running timer without saving it again", async () => {
    const savedState = createRunningFocusTimerState();
    const { desktop } = await setup(savedState);

    expect(getTimer()).toEqual(savedState);
    expect(desktop.command).not.toHaveBeenCalled();
    expect(desktop.showFocusWidget).toHaveBeenCalled();
  });

  it("records a finished focus block once", async () => {
    const { desktop, recordSession } = await setup(
      createRunningFocusTimerState(NOW, 2000)
    );

    await act(() => vi.advanceTimersByTimeAsync(5000));

    expect(recordSession).toHaveBeenCalledOnce();
    expect(desktop.showNotification).toHaveBeenCalledOnce();
    expect(getTimer()).toMatchObject({ phase: "break", status: "running" });
  });

  it("leaves a finished block to the window that leads", async () => {
    const { recordSession } = await setup(
      createRunningFocusTimerState(NOW, 2000),
      { isLeader: false }
    );

    await act(() => vi.advanceTimersByTimeAsync(5000));

    expect(recordSession).not.toHaveBeenCalled();
    expect(getTimer().phase).toBe("focus");
  });

  it("follows the global shortcuts", async () => {
    const { listeners } = await setup();

    act(() =>
      listeners.action?.({ action: "toggle", source: "global-shortcut" })
    );
    expect(getTimer().status).toBe("running");

    await act(() =>
      Promise.resolve(
        listeners.action?.({ action: "reset", source: "global-shortcut" })
      )
    );
    expect(getTimer().status).toBe("idle");
  });

  it("follows the other window but ignores older states", async () => {
    const { listeners } = await setup();
    const newer = createRunningFocusTimerState(new Date(NOW.getTime() + 1000));

    act(() => listeners.state?.(newer));
    act(() => listeners.state?.(createIdleFocusTimerState(NOW)));

    expect(getTimer()).toEqual(newer);
  });
});

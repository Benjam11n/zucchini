// @vitest-environment jsdom

import { act, renderHook } from "@testing-library/react";

import { useAppLifecycle } from "@/renderer/app/controller/use-app-lifecycle";
import { useTodayStore } from "@/renderer/features/today/state/today-store";
import { installMockDesktopApi } from "@/test/fixtures/desktop-api-mock";
import { createTestTodayState } from "@/test/fixtures/today-state";

const MORNING = new Date(2026, 2, 10, 9);

describe("useAppLifecycle()", () => {
  const getToday = vi.fn(() =>
    createTestTodayState({
      date: `2026-03-${String(new Date().getDate()).padStart(2, "0")}`,
    })
  );

  beforeEach(async () => {
    vi.useFakeTimers({ now: MORNING });
    getToday.mockClear();
    useTodayStore.setState({ todayState: null });
    installMockDesktopApi({
      queries: {
        "habit.list": () => [],
        "history.summary": () => [],
        "today.get": getToday,
        "weeklyReview.overview": () => ({
          availableWeeks: [],
          latestReview: null,
          trend: [],
        }),
      },
    });
    renderHook(() =>
      useAppLifecycle(useTodayStore((store) => store.todayState?.date))
    );
    await act(() => vi.advanceTimersByTimeAsync(0));
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("reloads at midnight", async () => {
    expect(getToday).toHaveBeenCalledOnce();

    await act(() => vi.advanceTimersByTimeAsync(15 * 60 * 60 * 1000));

    expect(getToday).toHaveBeenCalledTimes(2);
    expect(useTodayStore.getState().todayState?.date).toBe("2026-03-11");
  });

  it("reloads on focus only when the day changed", async () => {
    await act(() => Promise.resolve(window.dispatchEvent(new Event("focus"))));
    expect(getToday).toHaveBeenCalledOnce();

    vi.setSystemTime(new Date(2026, 2, 11, 9));
    await act(() => Promise.resolve(window.dispatchEvent(new Event("focus"))));
    expect(getToday).toHaveBeenCalledTimes(2);
  });
});

// @vitest-environment jsdom

import {
  reloadToday,
  runTodayCommand,
} from "@/renderer/app/controller/today-actions";
import { useTodayStore } from "@/renderer/features/today/state/today-store";
import type { HabitStatusPatch } from "@/shared/read-models/habit-status-patch";
import { installMockDesktopApi } from "@/test/fixtures/desktop-api-mock";
import { createTestHabit } from "@/test/fixtures/habit";
import { createTestTodayState } from "@/test/fixtures/today-state";

const TOGGLE = { payload: { habitId: 1 }, type: "habit.toggle" } as const;
const habit = createTestHabit();
const doneHabit = createTestHabit({ completed: true, completedCount: 1 });
const queries = {
  "habit.list": () => [habit],
  "today.get": () => createTestTodayState({ habits: [habit] }),
};

const isDone = () =>
  useTodayStore.getState().todayState?.habits[0]?.completed ?? null;

describe("runTodayCommand()", () => {
  it("shows a toggled habit before the main process confirms it", async () => {
    const { promise, resolve } = Promise.withResolvers<HabitStatusPatch>();
    installMockDesktopApi({
      commands: { "habit.toggle": () => promise },
      queries,
    });
    await reloadToday();

    const result = runTodayCommand(TOGGLE);
    expect(isDone()).toBe(true);
    expect(useTodayStore.getState().todayState?.habitStreaks[1]).toEqual({
      bestStreak: 1,
      currentStreak: 1,
    });

    const streak = { ...createTestTodayState().streak, currentStreak: 4 };
    resolve({ ...createTestTodayState(), habit: doneHabit, streak });
    await expect(result).resolves.toBe(true);
    expect(isDone()).toBe(true);
    expect(useTodayStore.getState().todayState?.streak).toEqual(streak);
  });

  it("ignores the response to an older click on the same habit", async () => {
    const responses = [
      Promise.withResolvers<HabitStatusPatch>(),
      Promise.withResolvers<HabitStatusPatch>(),
    ] as const;
    let clickCount = 0;
    installMockDesktopApi({
      commands: {
        "habit.toggle": () => {
          clickCount += 1;
          return responses[clickCount === 1 ? 0 : 1].promise;
        },
      },
      queries,
    });
    await reloadToday();

    const clicks = [
      runTodayCommand({ ...TOGGLE }),
      runTodayCommand({ ...TOGGLE }),
    ];
    responses[1].resolve({ ...createTestTodayState(), habit });
    await clicks[1];
    responses[0].resolve({ ...createTestTodayState(), habit: doneHabit });
    await clicks[0];

    expect(isDone()).toBe(false);
  });

  it("goes back to the saved state after a failure", async () => {
    installMockDesktopApi({
      commands: {
        "habit.toggle": () => Promise.reject(new Error("Disk full")),
      },
      queries,
    });
    await reloadToday();

    await expect(runTodayCommand(TOGGLE)).resolves.toBe(false);
    expect(isDone()).toBe(false);
  });

  it("shows a new habit order before it is saved", async () => {
    const habits = [createTestHabit({ id: 1 }), createTestHabit({ id: 2 })];
    const { promise, resolve } = Promise.withResolvers<unknown>();
    installMockDesktopApi({
      commands: { "habit.reorder": () => promise },
      queries: {
        "habit.list": () => habits,
        "today.get": () => createTestTodayState({ habits }),
      },
    });
    await reloadToday();

    const result = runTodayCommand({
      payload: { habitIds: [2, 1] },
      type: "habit.reorder",
    });
    expect(useTodayStore.getState().managedHabits.map(({ id }) => id)).toEqual([
      2, 1,
    ]);

    resolve(createTestTodayState({ habits: habits.toReversed() }));
    await result;
  });
});

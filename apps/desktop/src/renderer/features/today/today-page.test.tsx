// @vitest-environment jsdom

import { act, fireEvent, render, screen } from "@testing-library/react";
import type { ComponentProps } from "react";

import type { HistoryDay } from "@/shared/domain/history";
import { installMockDesktopApi } from "@/test/fixtures/desktop-api-mock";
import { createTestHabit } from "@/test/fixtures/habit";
import { createTestTodayState } from "@/test/fixtures/today-state";

import { TodayPage } from "./today-page";

function createHistoryDay(date: string): HistoryDay {
  return {
    categoryProgress: [],
    date,
    focusMinutes: 0,
    focusQuotaGoals: [],
    habits: [
      createTestHabit({
        completed: true,
        completedCount: 1,
        name: "Old habit",
      }),
    ],
    summary: {
      allCompleted: true,
      completedAt: `${date}T12:00:00.000Z`,
      date,
      dayStatus: null,
      freezeUsed: false,
      streakCountAfterDay: 1,
    },
  };
}

const plan = createTestHabit({ id: 1, name: "Plan" });
const read = createTestHabit({ id: 2, name: "Read" });
const run = createTestHabit({
  completedCount: 1,
  frequency: "weekly",
  id: 3,
  name: "Run",
  targetCount: 3,
});
const stretch = {
  ...createTestHabit({ id: 4, name: "Stretch" }),
  sourceDate: "2026-03-09",
  targetDate: "2026-03-10",
};
const everyKindOfHabit = createTestTodayState({
  habitCarryovers: [stretch],
  habits: [plan, read, run],
});

function renderPage(props: Partial<ComponentProps<typeof TodayPage>> = {}) {
  const onCommand = vi.fn().mockResolvedValue(true);
  const page = (nextProps: Partial<ComponentProps<typeof TodayPage>> = {}) => (
    <TodayPage
      history={[]}
      historyDays={{}}
      managedHabits={[plan]}
      onCommand={onCommand}
      onLoadHistoryDay={vi.fn()}
      state={createTestTodayState({ habits: [plan] })}
      {...props}
      {...nextProps}
    />
  );
  const { rerender } = render(page());

  return {
    onCommand,
    update: (nextProps: Partial<ComponentProps<typeof TodayPage>>) =>
      rerender(page(nextProps)),
  };
}

const press = (key: string, options: KeyboardEventInit = {}) =>
  fireEvent.keyDown(document.activeElement ?? document.body, {
    key,
    ...options,
  });

const getFocusedRow = () => document.activeElement?.textContent;

describe("today page", () => {
  beforeEach(() => {
    localStorage.clear();
    installMockDesktopApi();
  });

  it("toggles a daily habit", () => {
    const { onCommand } = renderPage();

    fireEvent.click(screen.getByRole("checkbox", { name: /Plan/u }));

    expect(onCommand).toHaveBeenCalledWith({
      payload: { habitId: 1 },
      type: "habit.toggle",
    });
  });

  it("changes periodic progress with the buttons", () => {
    const { onCommand } = renderPage({ state: everyKindOfHabit });

    fireEvent.click(
      screen.getByRole("button", { name: "Increase progress for Run" })
    );
    fireEvent.click(
      screen.getByRole("button", { name: "Decrease progress for Run" })
    );

    expect(onCommand.mock.calls.map(([{ type }]) => type)).toEqual([
      "habit.incrementProgress",
      "habit.decrementProgress",
    ]);
  });

  it("resumes a paused habit", () => {
    const { onCommand } = renderPage({
      managedHabits: [{ ...plan, pausedAt: "2026-03-09T00:00:00.000Z" }],
      state: createTestTodayState(),
    });

    fireEvent.click(screen.getByRole("button", { name: "Resume Plan" }));

    expect(onCommand).toHaveBeenCalledWith({
      payload: { habitId: 1 },
      type: "habit.resume",
    });
  });

  it("opens habit management", () => {
    renderPage();

    fireEvent.click(screen.getByRole("button", { name: "Manage" }));

    expect(
      screen.getByRole("dialog", { name: "Manage habits" })
    ).toBeInTheDocument();
  });

  it("shows a past day read-only and returns to today", () => {
    const onLoadHistoryDay = vi.fn();
    const { onCommand, update } = renderPage({
      history: [createHistoryDay("2026-03-10"), createHistoryDay("2026-03-09")],
      onLoadHistoryDay,
    });

    expect(screen.queryByRole("button", { name: /Tue/u })).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: /Mon/u }));
    expect(onLoadHistoryDay).toHaveBeenCalledWith("2026-03-09");
    expect(screen.getByText("Loading history…")).toBeInTheDocument();

    update({ historyDays: { "2026-03-09": createHistoryDay("2026-03-09") } });
    fireEvent.click(screen.getByText("Old habit"));
    expect(onCommand).not.toHaveBeenCalled();
    expect(screen.queryByText("Plan")).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Today" }));
    expect(screen.getByText("Plan")).toBeInTheDocument();
  });

  it("moves through every row with the arrow keys", () => {
    const { onCommand } = renderPage({ state: everyKindOfHabit });
    expect(getFocusedRow()).toContain("Plan");

    press("ArrowDown");
    press("ArrowDown");
    expect(getFocusedRow()).toContain("Stretch");
    press(" ");
    expect(onCommand).toHaveBeenLastCalledWith({
      payload: { habitId: 4, sourceDate: "2026-03-09" },
      type: "today.toggleCarryover",
    });

    press("ArrowDown");
    expect(getFocusedRow()).toContain("Run");
    press("ArrowRight");
    press("ArrowLeft");
    expect(onCommand.mock.calls.slice(-2).map(([{ type }]) => type)).toEqual([
      "habit.incrementProgress",
      "habit.decrementProgress",
    ]);

    press("ArrowDown");
    expect(getFocusedRow()).toContain("Plan");
  });

  it("moves between incomplete rows with N", () => {
    renderPage({
      state: createTestTodayState({
        habits: [
          plan,
          { ...read, completed: true },
          createTestHabit({ id: 5, name: "Walk" }),
        ],
      }),
    });

    press("n");
    expect(getFocusedRow()).toContain("Walk");
    press("N", { shiftKey: true });
    expect(getFocusedRow()).toContain("Plan");
  });

  it("skips daily rows on a rest day", () => {
    renderPage({ state: { ...everyKindOfHabit, dayStatus: "rest" } });

    expect(getFocusedRow()).toContain("Stretch");
    expect(screen.getByRole("checkbox", { name: /Plan/u })).toBeDisabled();
  });

  it("celebrates once the last habit is done", () => {
    const { update } = renderPage();
    const mascot = "Celebrating Zucchini mascot";
    expect(screen.queryByAltText(mascot)).toBeNull();

    act(() =>
      update({
        state: createTestTodayState({ habits: [{ ...plan, completed: true }] }),
      })
    );

    expect(screen.getByAltText(mascot)).toBeInTheDocument();
  });
});

// @vitest-environment jsdom
import { render, screen } from "@testing-library/react";

import type { Habit } from "@/shared/domain/habit";

import { HabitManagementList } from "./habit-management-list";

function createHabit(id: number, name: string): Habit {
  return {
    category: "productivity",
    createdAt: "2026-01-01T00:00:00.000Z",
    frequency: "daily",
    id,
    isArchived: false,
    name,
    sortOrder: id,
  };
}

describe("HabitManagementList", () => {
  it("shows the archive undo banner without hiding the next habit", () => {
    const noop = vi.fn();

    render(
      <HabitManagementList
        dragState={null}
        expandedHabitId={null}
        habits={[createHabit(2, "Second"), createHabit(3, "Third")]}
        onArchiveHabit={noop}
        onDragStateChange={noop}
        onDrop={noop}
        onExpandedHabitChange={noop}
        onPauseHabit={noop}
        onRenameHabit={noop}
        onReorderHabits={noop}
        onResumeHabit={noop}
        onUndoArchive={noop}
        onUpdateHabitCategory={noop}
        onUpdateHabitFrequency={noop}
        onUpdateHabitTargetCount={noop}
        onUpdateHabitWeekdays={noop}
        recentArchivedHabit={{
          frequency: "daily",
          habitId: 1,
          habitName: "First",
          index: 0,
        }}
      />
    );

    expect(screen.getByText("Archived First")).toBeInTheDocument();
    expect(screen.getByText("Second")).toBeInTheDocument();
    expect(screen.getByText("Third")).toBeInTheDocument();
  });
});

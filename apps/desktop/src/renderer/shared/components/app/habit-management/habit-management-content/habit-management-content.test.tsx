// @vitest-environment jsdom

import { fireEvent, render, screen, waitFor } from "@testing-library/react";

import type { Habit } from "@/shared/domain/habit";
import { createTestHabit } from "@/test/fixtures/habit";

import { HabitManagementContent } from "./habit-management-content";

function renderContent(habits: Habit[]) {
  const onCommand = vi.fn().mockResolvedValue(true);
  render(<HabitManagementContent habits={habits} onCommand={onCommand} />);
  return onCommand;
}

const click = (name: string) =>
  fireEvent.click(screen.getByRole("button", { name }));

describe("habit management content", () => {
  it("creates a habit and clears the form", async () => {
    const onCommand = renderContent([]);
    const nameInput = screen.getByLabelText("Name");
    expect(nameInput).toHaveFocus();
    expect(screen.getByRole("button", { name: "Add habit" })).toBeDisabled();

    fireEvent.change(nameInput, { target: { value: " Drink water " } });
    click("Weekly");
    click("Increase target count for weekly habit");
    click("Add habit");

    await expect(
      screen.findByText('Added "Drink water".')
    ).resolves.toBeInTheDocument();
    expect(onCommand).toHaveBeenCalledWith({
      payload: {
        category: "productivity",
        frequency: "weekly",
        name: "Drink water",
        selectedWeekdays: null,
        targetCount: 2,
      },
      type: "habit.create",
    });
    expect(nameInput).toHaveValue("");
  });

  it("edits one habit at a time", () => {
    const onCommand = renderContent([
      createTestHabit({ id: 1 }),
      createTestHabit({ id: 2 }),
    ]);

    click("Edit Habit 1");
    click("Edit Habit 2");
    expect(screen.queryByDisplayValue("Habit 1")).not.toBeInTheDocument();

    const nameInput = screen.getByDisplayValue("Habit 2");
    fireEvent.change(nameInput, { target: { value: "  " } });
    fireEvent.blur(nameInput);
    expect(nameInput).toHaveValue("Habit 2");
    expect(onCommand).not.toHaveBeenCalled();

    fireEvent.change(nameInput, { target: { value: "Read" } });
    fireEvent.blur(nameInput);
    expect(onCommand).toHaveBeenCalledWith({
      payload: { habitId: 2, name: "Read" },
      type: "habit.rename",
    });
  });

  it("archives on the second click and can undo it", async () => {
    const onCommand = renderContent([createTestHabit()]);

    click("Archive Habit 1");
    expect(onCommand).not.toHaveBeenCalled();
    click("Confirm: Archive Habit 1");
    fireEvent.click(await screen.findByRole("button", { name: "Undo" }));

    expect(onCommand.mock.calls.map(([{ type }]) => type)).toEqual([
      "habit.archive",
      "habit.unarchive",
    ]);
  });

  it("sorts by category and can undo it", async () => {
    const onCommand = renderContent([
      createTestHabit({ id: 1 }),
      createTestHabit({ category: "fitness", id: 2 }),
    ]);

    click("Auto sort");
    fireEvent.click(await screen.findByRole("button", { name: "Undo" }));

    expect(onCommand.mock.calls.map(([{ payload }]) => payload)).toEqual([
      { habitIds: [2, 1] },
      { habitIds: [1, 2] },
    ]);
  });

  it("moves a habit within its frequency and sends the full order", () => {
    const onCommand = renderContent([
      createTestHabit({ id: 1 }),
      createTestHabit({ frequency: "weekly", id: 2 }),
      createTestHabit({ frequency: "monthly", id: 3 }),
      createTestHabit({ frequency: "weekly", id: 4 }),
    ]);

    expect(
      screen.getByRole("button", { name: "Move Habit 2 up" })
    ).toBeDisabled();
    click("Move Habit 4 up");

    expect(onCommand).toHaveBeenCalledWith({
      payload: { habitIds: [1, 4, 2, 3] },
      type: "habit.reorder",
    });
  });

  it("reorders by dragging", async () => {
    const onCommand = renderContent([
      createTestHabit({ id: 1 }),
      createTestHabit({ id: 2 }),
    ]);

    fireEvent.dragStart(
      screen.getByRole("button", { name: "Drag to reorder Habit 1" }),
      { dataTransfer: {} }
    );
    const target = screen.getByRole("button", { name: "Edit Habit 2" });
    fireEvent.dragOver(target, { clientY: 1 });
    fireEvent.drop(target);

    await waitFor(() =>
      expect(onCommand).toHaveBeenCalledWith({
        payload: { habitIds: [2, 1] },
        type: "habit.reorder",
      })
    );
  });
});

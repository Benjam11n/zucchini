// @vitest-environment jsdom

import { fireEvent, render, screen } from "@testing-library/react";

import type { FocusQuotaGoalWithStatus } from "@/shared/domain/goal";

import { FocusQuotaSettingsCard } from "./focus-quota-settings-card";

const weeklyGoal: FocusQuotaGoalWithStatus = {
  archivedAt: null,
  completed: false,
  completedMinutes: 30,
  createdAt: "2026-04-01T00:00:00.000Z",
  frequency: "weekly",
  id: 7,
  isArchived: false,
  kind: "focus-quota",
  periodEnd: "2026-04-06",
  periodStart: "2026-03-31",
  targetMinutes: 180,
};

function renderCard(focusQuotaGoals: FocusQuotaGoalWithStatus[] = []) {
  const onCommand = vi.fn().mockResolvedValue(true);
  render(
    <FocusQuotaSettingsCard
      focusQuotaGoals={focusQuotaGoals}
      onCommand={onCommand}
    />
  );
  return onCommand;
}

function addWeeklyGoal(minutes: string) {
  const input = screen.getByLabelText("Weekly focus quota in minutes");
  fireEvent.change(input, { target: { value: minutes } });
  fireEvent.click(
    screen.getAllByRole("button", { name: "Add" })[0] as HTMLElement
  );
}

describe("FocusQuotaSettingsCard", () => {
  it("adds a weekly goal", () => {
    const onCommand = renderCard();

    addWeeklyGoal("180");

    expect(onCommand).toHaveBeenCalledWith({
      payload: { frequency: "weekly", targetMinutes: 180 },
      type: "focusQuotaGoal.upsert",
    });
  });

  it("does not add a goal that is too small", () => {
    const onCommand = renderCard();

    addWeeklyGoal("10");

    expect(onCommand).not.toHaveBeenCalled();
  });

  it("archives a goal on the second click", () => {
    const onCommand = renderCard([weeklyGoal]);

    fireEvent.click(
      screen.getByRole("button", { name: "Archive Weekly focus quota" })
    );
    expect(onCommand).not.toHaveBeenCalled();
    fireEvent.click(
      screen.getByRole("button", {
        name: "Confirm: Archive Weekly focus quota",
      })
    );

    expect(onCommand).toHaveBeenCalledWith({
      payload: { goalId: 7 },
      type: "focusQuotaGoal.archive",
    });
  });
});

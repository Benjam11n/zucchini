// @vitest-environment jsdom

import { fireEvent, render, screen, waitFor } from "@testing-library/react";

import { WindDownPage } from "./wind-down-page";

function renderPage() {
  const onCommand = vi.fn().mockResolvedValue(true);
  render(
    <WindDownPage
      onCommand={onCommand}
      windDown={{
        actions: [
          {
            completed: false,
            completedAt: null,
            createdAt: "2026-04-04T00:00:00.000Z",
            id: 3,
            name: "Stretch",
            sortOrder: 0,
          },
        ],
        completedCount: 0,
        date: "2026-04-04",
        isComplete: false,
        totalCount: 1,
      }}
    />
  );
  return onCommand;
}

describe("WindDownPage", () => {
  it("creates an action and clears the form", async () => {
    const onCommand = renderPage();
    const nameInput = screen.getByLabelText("New wind down action");

    fireEvent.change(nameInput, { target: { value: "Read" } });
    fireEvent.click(screen.getByRole("button", { name: "Add action" }));

    expect(onCommand).toHaveBeenCalledWith({
      payload: { name: "Read" },
      type: "windDown.createAction",
    });
    await waitFor(() => expect(nameInput).toHaveValue(""));
  });

  it("renames an action", () => {
    const onCommand = renderPage();

    fireEvent.click(screen.getByRole("button", { name: "Edit Stretch" }));
    const nameInput = screen.getByLabelText("Name of Stretch");
    fireEvent.change(nameInput, { target: { value: "Yoga" } });
    fireEvent.blur(nameInput);

    expect(onCommand).toHaveBeenCalledWith({
      payload: { actionId: 3, name: "Yoga" },
      type: "windDown.renameAction",
    });
  });

  it("deletes an action on the second click", () => {
    const onCommand = renderPage();

    fireEvent.click(screen.getByRole("button", { name: "Delete Stretch" }));
    expect(onCommand).not.toHaveBeenCalled();
    fireEvent.click(
      screen.getByRole("button", { name: "Confirm: Delete Stretch" })
    );

    expect(onCommand).toHaveBeenCalledWith({
      payload: { actionId: 3 },
      type: "windDown.deleteAction",
    });
  });
});

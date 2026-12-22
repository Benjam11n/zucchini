import { createTestHabit } from "@/test/fixtures/habit";

import { moveHabit, sortHabitsByCategory } from "./reorder-habits";

const habits = [1, 2, 3].map((id) => createTestHabit({ id }));

describe("moveHabit()", () => {
  it.each([
    [1, 3, "after", [2, 3, 1]],
    [1, 3, "before", [2, 1, 3]],
    [3, 1, "before", [3, 1, 2]],
    [2, 2, "after", [1, 2, 3]],
  ] as const)("moves %i to %i (%s)", (habitId, targetId, position, order) => {
    expect(
      moveHabit(habits, habitId, targetId, position).map(({ id }) => id)
    ).toEqual(order);
  });
});

describe("sortHabitsByCategory()", () => {
  it("groups by ring order and keeps the order inside a category", () => {
    const mixedHabits = [
      createTestHabit({ category: "productivity", id: 1 }),
      createTestHabit({ category: "nutrition", id: 2 }),
      createTestHabit({ category: "fitness", id: 3 }),
      createTestHabit({ category: "nutrition", id: 4 }),
    ];

    expect(sortHabitsByCategory(mixedHabits).map(({ id }) => id)).toEqual([
      3, 2, 4, 1,
    ]);
  });
});

import { AppApplicationService } from "@/main/app/application-service";
import {
  habitCarryovers,
  habitPausePeriods,
  habitPeriodStatus,
  habits,
} from "@/main/infra/db/schema";
import { SqliteAppRepository } from "@/main/infra/persistence/sqlite-app-repository";
import type { CreateFocusSessionInput } from "@/shared/domain/focus-session";
import type {
  Habit,
  HabitCategory,
  HabitFrequency,
} from "@/shared/domain/habit";
import { getHabitPeriod } from "@/shared/domain/habit-period";
import type { DailySummary, StreakState } from "@/shared/domain/streak";
import { FakeClock } from "@/test/fixtures/fake-clock";

const DEFAULT_HABIT: Habit = {
  category: "productivity",
  createdAt: "2026-03-01T00:00:00.000Z",
  frequency: "daily",
  id: 1,
  isArchived: false,
  name: "Habit 1",
  selectedWeekdays: null,
  sortOrder: 0,
  targetCount: 1,
};
const DEFAULT_STREAK: StreakState = {
  availableFreezes: 1,
  bestStreak: 5,
  currentStreak: 3,
  lastEvaluatedDate: "2026-03-05",
};

/** The real repository on an in-memory database, plus seeding helpers. */
class TestRepository extends SqliteAppRepository {
  constructor() {
    super({ databasePath: ":memory:" });
    this.initializeSchema();
    this.seedDefaults("Asia/Singapore");
    this.saveHabit(DEFAULT_HABIT);
    this.streaks.savePersistedStreakState(DEFAULT_STREAK);
  }

  saveHabit({ pausedAt, ...habit }: Habit): void {
    const row = {
      ...habit,
      selectedWeekdays: habit.selectedWeekdays
        ? JSON.stringify(habit.selectedWeekdays)
        : null,
    };
    const db = this.client.getDrizzle();
    db.insert(habits)
      .values(row)
      .onConflictDoUpdate({ set: row, target: habits.id })
      .run();

    if (pausedAt) {
      db.insert(habitPausePeriods)
        .values({ habitId: habit.id, pausedAt })
        .run();
    }
  }

  saveCarryover(carryover: {
    completed: boolean;
    habitId: number;
    sourceDate: string;
    targetDate: string;
  }): void {
    // Carryovers are read through their source day's status row.
    this.setStatusForDate(
      carryover.sourceDate,
      new Map([[carryover.habitId, false]])
    );
    this.client
      .getDrizzle()
      .insert(habitCarryovers)
      .values({
        ...carryover,
        createdAt: `${carryover.sourceDate}T23:59:59.000Z`,
      })
      .run();
  }

  setStatusForDate(
    date: string,
    values: Map<number, boolean>,
    frequency: HabitFrequency = "daily"
  ): void {
    const period = getHabitPeriod(frequency, date);

    for (const [habitId, done] of values) {
      const habit = this.client
        .getDrizzle()
        .select()
        .from(habits)
        .all()
        .find((candidate) => candidate.id === habitId);
      if (!habit) {
        throw new Error(`Seed habit ${habitId} before its status.`);
      }

      this.client
        .getDrizzle()
        .insert(habitPeriodStatus)
        .values({
          completed: done && habit.targetCount <= 1,
          completedCount: done ? 1 : 0,
          frequency,
          habitCategory: habit.category,
          habitCreatedAt: habit.createdAt,
          habitId,
          habitName: habit.name,
          habitSelectedWeekdays: habit.selectedWeekdays,
          habitSortOrder: habit.sortOrder,
          habitTargetCount: habit.targetCount,
          periodEnd: period.end,
          periodStart: period.start,
        })
        .onConflictDoNothing()
        .run();
    }
  }

  getDailySummary(date: string): DailySummary | undefined {
    return this.history.getDailySummariesInRange(date, date)[0];
  }

  getHabitStreak(habitId: number) {
    return this.streaks.getPersistedHabitStreakStates([habitId])[0];
  }

  getCategoryStreak(category: HabitCategory) {
    return this.streaks
      .getPersistedCategoryStreakStates()
      .find((state) => state.category === category);
  }
}

describe("habitService rollover", () => {
  it("automatically carries unfinished habits once and uses a freeze when carryovers expire incomplete", () => {
    const repository = new TestRepository();
    repository.streaks.savePersistedHabitStreakStates([
      {
        bestStreak: 5,
        currentStreak: 3,
        habitId: 1,
        lastEvaluatedDate: "2026-03-05",
      },
    ]);
    repository.setStatusForDate("2026-03-06", new Map([[1, false]]));
    repository.setStatusForDate("2026-03-07", new Map([[1, false]]));

    const service = new AppApplicationService(
      repository,
      new FakeClock("2026-03-08", "2026-03-08T09:00:00.000Z")
    );

    const todayState = service.read({ type: "today.get" });

    expect(repository.getDailySummary("2026-03-06")).toStrictEqual({
      allCompleted: false,
      completedAt: null,
      date: "2026-03-06",
      dayStatus: "rescheduled",
      freezeUsed: false,
      streakCountAfterDay: 3,
    });

    expect(repository.getDailySummary("2026-03-07")).toStrictEqual({
      allCompleted: false,
      completedAt: null,
      date: "2026-03-07",
      dayStatus: null,
      freezeUsed: true,
      streakCountAfterDay: 3,
    });

    expect(
      repository.history.getHabitCarryoversForDate("2026-03-07")
    ).toMatchObject([
      {
        completed: false,
        id: 1,
        sourceDate: "2026-03-06",
        targetDate: "2026-03-07",
      },
    ]);
    expect(
      repository.history.getHabitCarryoversForDate("2026-03-08")
    ).toMatchObject([
      {
        completed: false,
        id: 1,
        sourceDate: "2026-03-07",
        targetDate: "2026-03-08",
      },
    ]);
    expect(todayState.streak).toStrictEqual({
      availableFreezes: 0,
      bestStreak: 5,
      currentStreak: 3,
      lastEvaluatedDate: "2026-03-07",
    });
    expect(repository.getHabitStreak(1)).toStrictEqual({
      bestStreak: 5,
      currentStreak: 3,
      habitId: 1,
      lastEvaluatedDate: "2026-03-07",
    });
  });

  it("increments category streaks only when all daily habits in the category complete", () => {
    const repository = new TestRepository();
    repository.streaks.savePersistedStreakState({
      availableFreezes: 0,
      bestStreak: 3,
      currentStreak: 1,
      lastEvaluatedDate: "2026-03-05",
    });
    repository.saveHabit({
      category: "fitness",
      createdAt: "2026-03-01T00:00:00.000Z",
      frequency: "daily",
      id: 2,
      isArchived: false,
      name: "Run",
      selectedWeekdays: null,
      sortOrder: 1,
      targetCount: 1,
    });
    repository.streaks.savePersistedCategoryStreakStates([
      {
        bestStreak: 3,
        category: "productivity",
        currentStreak: 1,
        lastEvaluatedDate: "2026-03-05",
      },
    ]);
    repository.streaks.savePersistedCategoryStreakStates([
      {
        bestStreak: 2,
        category: "fitness",
        currentStreak: 2,
        lastEvaluatedDate: "2026-03-05",
      },
    ]);
    repository.setStatusForDate(
      "2026-03-06",
      new Map([
        [1, true],
        [2, true],
      ])
    );
    repository.setStatusForDate(
      "2026-03-07",
      new Map([
        [1, false],
        [2, true],
      ])
    );

    const service = new AppApplicationService(
      repository,
      new FakeClock("2026-03-08", "2026-03-08T09:00:00.000Z")
    );

    service.read({ type: "today.get" });

    expect(repository.getCategoryStreak("productivity")).toStrictEqual({
      bestStreak: 3,
      category: "productivity",
      currentStreak: 2,
      lastEvaluatedDate: "2026-03-07",
    });
    expect(repository.getCategoryStreak("fitness")).toStrictEqual({
      bestStreak: 4,
      category: "fitness",
      currentStreak: 4,
      lastEvaluatedDate: "2026-03-07",
    });
  });

  it("increments completed category streaks when another category is rescheduled", () => {
    const repository = new TestRepository();
    repository.streaks.savePersistedStreakState({
      availableFreezes: 0,
      bestStreak: 3,
      currentStreak: 1,
      lastEvaluatedDate: "2026-03-05",
    });
    repository.saveHabit({
      category: "fitness",
      createdAt: "2026-03-01T00:00:00.000Z",
      frequency: "daily",
      id: 2,
      isArchived: false,
      name: "Run",
      selectedWeekdays: null,
      sortOrder: 1,
      targetCount: 1,
    });
    repository.streaks.savePersistedCategoryStreakStates([
      {
        bestStreak: 3,
        category: "productivity",
        currentStreak: 1,
        lastEvaluatedDate: "2026-03-05",
      },
    ]);
    repository.streaks.savePersistedCategoryStreakStates([
      {
        bestStreak: 2,
        category: "fitness",
        currentStreak: 2,
        lastEvaluatedDate: "2026-03-05",
      },
    ]);
    repository.setStatusForDate(
      "2026-03-06",
      new Map([
        [1, false],
        [2, true],
      ])
    );

    const service = new AppApplicationService(
      repository,
      new FakeClock("2026-03-07", "2026-03-07T09:00:00.000Z")
    );

    service.read({ type: "today.get" });

    expect(repository.getCategoryStreak("productivity")).toStrictEqual({
      bestStreak: 3,
      category: "productivity",
      currentStreak: 1,
      lastEvaluatedDate: "2026-03-06",
    });
    expect(repository.getCategoryStreak("fitness")).toStrictEqual({
      bestStreak: 3,
      category: "fitness",
      currentStreak: 3,
      lastEvaluatedDate: "2026-03-06",
    });
  });

  it("increments habit streaks when another habit has an incomplete carryover", () => {
    const repository = new TestRepository();
    repository.streaks.savePersistedStreakState({
      availableFreezes: 0,
      bestStreak: 3,
      currentStreak: 1,
      lastEvaluatedDate: "2026-03-05",
    });
    repository.saveHabit({
      category: "fitness",
      createdAt: "2026-03-01T00:00:00.000Z",
      frequency: "daily",
      id: 2,
      isArchived: false,
      name: "Run",
      selectedWeekdays: null,
      sortOrder: 1,
      targetCount: 1,
    });
    repository.streaks.savePersistedHabitStreakStates([
      {
        bestStreak: 3,
        currentStreak: 3,
        habitId: 1,
        lastEvaluatedDate: "2026-03-05",
      },
    ]);
    repository.streaks.savePersistedHabitStreakStates([
      {
        bestStreak: 2,
        currentStreak: 2,
        habitId: 2,
        lastEvaluatedDate: "2026-03-05",
      },
    ]);
    repository.saveCarryover({
      completed: false,
      habitId: 1,
      sourceDate: "2026-03-05",
      targetDate: "2026-03-06",
    });
    repository.setStatusForDate(
      "2026-03-06",
      new Map([
        [1, true],
        [2, true],
      ])
    );

    const service = new AppApplicationService(
      repository,
      new FakeClock("2026-03-07", "2026-03-07T09:00:00.000Z")
    );

    service.read({ type: "today.get" });

    expect(repository.getHabitStreak(1)).toStrictEqual({
      bestStreak: 3,
      currentStreak: 0,
      habitId: 1,
      lastEvaluatedDate: "2026-03-06",
    });
    expect(repository.getHabitStreak(2)).toStrictEqual({
      bestStreak: 3,
      currentStreak: 3,
      habitId: 2,
      lastEvaluatedDate: "2026-03-06",
    });
  });

  it("keeps category streaks neutral for empty and automatically rescheduled category days", () => {
    const repository = new TestRepository();
    repository.streaks.savePersistedStreakState({
      availableFreezes: 1,
      bestStreak: 3,
      currentStreak: 3,
      lastEvaluatedDate: "2026-03-05",
    });
    repository.streaks.savePersistedCategoryStreakStates([
      {
        bestStreak: 4,
        category: "fitness",
        currentStreak: 4,
        lastEvaluatedDate: "2026-03-05",
      },
    ]);
    repository.setStatusForDate("2026-03-06", new Map([[1, false]]));
    const habit = DEFAULT_HABIT;
    repository.saveHabit({ ...habit, category: "productivity" });

    const service = new AppApplicationService(
      repository,
      new FakeClock("2026-03-07", "2026-03-07T09:00:00.000Z")
    );

    service.read({ type: "today.get" });

    expect(repository.getDailySummary("2026-03-06")).toMatchObject({
      dayStatus: "rescheduled",
      freezeUsed: false,
    });
    expect(repository.getCategoryStreak("fitness")).toStrictEqual({
      bestStreak: 4,
      category: "fitness",
      currentStreak: 4,
      lastEvaluatedDate: "2026-03-06",
    });
  });

  it("increments the streak once when incoming carryovers and daily habits complete", () => {
    const repository = new TestRepository();
    repository.streaks.savePersistedStreakState({
      availableFreezes: 0,
      bestStreak: 3,
      currentStreak: 3,
      lastEvaluatedDate: "2026-03-08",
    });
    repository.saveCarryover({
      completed: true,
      habitId: 1,
      sourceDate: "2026-03-08",
      targetDate: "2026-03-09",
    });
    repository.setStatusForDate("2026-03-09", new Map([[1, true]]));

    const service = new AppApplicationService(
      repository,
      new FakeClock("2026-03-10", "2026-03-10T09:00:00.000Z")
    );

    const today = service.read({ type: "today.get" });

    expect(repository.getDailySummary("2026-03-09")).toMatchObject({
      allCompleted: true,
      dayStatus: null,
      freezeUsed: false,
      streakCountAfterDay: 4,
    });
    expect(today.streak.currentStreak).toBe(4);
  });

  it("breaks the streak when incoming carryovers expire incomplete", () => {
    const repository = new TestRepository();
    repository.streaks.savePersistedStreakState({
      availableFreezes: 0,
      bestStreak: 3,
      currentStreak: 3,
      lastEvaluatedDate: "2026-03-08",
    });
    repository.streaks.savePersistedHabitStreakStates([
      {
        bestStreak: 3,
        currentStreak: 3,
        habitId: 1,
        lastEvaluatedDate: "2026-03-08",
      },
    ]);
    repository.streaks.savePersistedCategoryStreakStates([
      {
        bestStreak: 3,
        category: "productivity",
        currentStreak: 3,
        lastEvaluatedDate: "2026-03-08",
      },
    ]);
    repository.saveCarryover({
      completed: false,
      habitId: 1,
      sourceDate: "2026-03-08",
      targetDate: "2026-03-09",
    });
    repository.setStatusForDate("2026-03-09", new Map([[1, true]]));

    const service = new AppApplicationService(
      repository,
      new FakeClock("2026-03-10", "2026-03-10T09:00:00.000Z")
    );

    const today = service.read({ type: "today.get" });

    expect(repository.getDailySummary("2026-03-09")).toMatchObject({
      allCompleted: false,
      dayStatus: null,
      freezeUsed: false,
      streakCountAfterDay: 0,
    });
    expect(today.streak.currentStreak).toBe(0);
    expect(repository.getHabitStreak(1)).toStrictEqual({
      bestStreak: 3,
      currentStreak: 0,
      habitId: 1,
      lastEvaluatedDate: "2026-03-09",
    });
    expect(repository.getCategoryStreak("productivity")).toStrictEqual({
      bestStreak: 3,
      category: "productivity",
      currentStreak: 0,
      lastEvaluatedDate: "2026-03-09",
    });
  });

  it("starts streaks when incoming carryovers expire incomplete from zero", () => {
    const repository = new TestRepository();
    repository.streaks.savePersistedStreakState({
      availableFreezes: 0,
      bestStreak: 0,
      currentStreak: 0,
      lastEvaluatedDate: "2026-03-08",
    });
    repository.streaks.savePersistedHabitStreakStates([
      {
        bestStreak: 0,
        currentStreak: 0,
        habitId: 1,
        lastEvaluatedDate: "2026-03-08",
      },
    ]);
    repository.streaks.savePersistedCategoryStreakStates([
      {
        bestStreak: 0,
        category: "productivity",
        currentStreak: 0,
        lastEvaluatedDate: "2026-03-08",
      },
    ]);
    repository.saveCarryover({
      completed: false,
      habitId: 1,
      sourceDate: "2026-03-08",
      targetDate: "2026-03-09",
    });
    repository.setStatusForDate("2026-03-09", new Map([[1, true]]));

    const service = new AppApplicationService(
      repository,
      new FakeClock("2026-03-10", "2026-03-10T09:00:00.000Z")
    );

    const today = service.read({ type: "today.get" });

    expect(repository.getDailySummary("2026-03-09")).toMatchObject({
      allCompleted: true,
      dayStatus: null,
      freezeUsed: false,
      streakCountAfterDay: 1,
    });
    expect(today.streak.currentStreak).toBe(1);
    expect(repository.getHabitStreak(1)).toStrictEqual({
      bestStreak: 1,
      currentStreak: 1,
      habitId: 1,
      lastEvaluatedDate: "2026-03-09",
    });
    expect(repository.getCategoryStreak("productivity")).toStrictEqual({
      bestStreak: 1,
      category: "productivity",
      currentStreak: 1,
      lastEvaluatedDate: "2026-03-09",
    });
  });

  it("does not re-carry expired carryovers but carries unfinished daily habits", () => {
    const repository = new TestRepository();
    repository.streaks.savePersistedStreakState({
      availableFreezes: 0,
      bestStreak: 3,
      currentStreak: 3,
      lastEvaluatedDate: "2026-03-08",
    });
    repository.saveCarryover({
      completed: false,
      habitId: 1,
      sourceDate: "2026-03-08",
      targetDate: "2026-03-09",
    });
    repository.setStatusForDate("2026-03-09", new Map([[1, false]]));

    const service = new AppApplicationService(
      repository,
      new FakeClock("2026-03-10", "2026-03-10T09:00:00.000Z")
    );

    service.read({ type: "today.get" });

    expect(
      repository.history.getHabitCarryoversForDate("2026-03-10")
    ).toMatchObject([
      {
        completed: false,
        id: 1,
        sourceDate: "2026-03-09",
        targetDate: "2026-03-10",
      },
    ]);
    expect(
      repository.history.getHabitCarryoversForDate("2026-03-10")
    ).toHaveLength(1);
  });

  it("keeps sick days neutral even with incomplete incoming carryovers", () => {
    const repository = new TestRepository();
    repository.streaks.savePersistedStreakState({
      availableFreezes: 0,
      bestStreak: 3,
      currentStreak: 3,
      lastEvaluatedDate: "2026-03-08",
    });
    repository.saveCarryover({
      completed: false,
      habitId: 1,
      sourceDate: "2026-03-08",
      targetDate: "2026-03-09",
    });
    repository.history.setDayStatus(
      "2026-03-09",
      "sick",
      "2026-03-09T09:00:00.000Z"
    );
    repository.setStatusForDate("2026-03-09", new Map([[1, false]]));

    const service = new AppApplicationService(
      repository,
      new FakeClock("2026-03-10", "2026-03-10T09:00:00.000Z")
    );

    const today = service.read({ type: "today.get" });

    expect(repository.getDailySummary("2026-03-09")).toMatchObject({
      dayStatus: "sick",
      freezeUsed: false,
      streakCountAfterDay: 3,
    });
    expect(
      repository.history.getHabitCarryoversForDate("2026-03-10")
    ).toHaveLength(0);
    expect(today.streak.currentStreak).toBe(3);
  });

  it("does not auto-carry paused or archived habits", () => {
    const repository = new TestRepository();
    const habit = DEFAULT_HABIT;
    repository.saveHabit({
      ...habit,
      pausedAt: "2026-03-08T09:00:00.000Z",
    });
    repository.saveHabit({
      category: "fitness",
      createdAt: "2026-03-01T00:00:00.000Z",
      frequency: "daily",
      id: 2,
      isArchived: true,
      name: "Run",
      selectedWeekdays: null,
      sortOrder: 1,
      targetCount: 1,
    });
    repository.streaks.savePersistedStreakState({
      ...DEFAULT_STREAK,
      lastEvaluatedDate: "2026-03-08",
    });

    const service = new AppApplicationService(
      repository,
      new FakeClock("2026-03-10", "2026-03-10T09:00:00.000Z")
    );

    service.read({ type: "today.get" });

    expect(
      repository.history.getHabitCarryoversForDate("2026-03-10")
    ).toHaveLength(0);
  });
});

describe("habit categories", () => {
  it("creates habits with the selected category", () => {
    const repository = new TestRepository();
    const service = new AppApplicationService(
      repository,
      new FakeClock("2026-03-08", "2026-03-08T09:00:00.000Z")
    );

    const todayState = service.execute({
      payload: {
        category: "nutrition",
        frequency: "daily",
        name: "Drink water",
      },
      type: "habit.create",
    });

    expect(todayState.habits[0]).toMatchObject({
      category: "nutrition",
      name: "Drink water",
      sortOrder: 0,
    });
    expect(todayState.habits[1]).toMatchObject({
      name: "Habit 1",
      sortOrder: 1,
    });
  });

  it("creates daily habits that are only due on selected weekdays", () => {
    const repository = new TestRepository();
    const service = new AppApplicationService(
      repository,
      new FakeClock("2026-03-10", "2026-03-10T09:00:00.000Z")
    );

    const todayState = service.execute({
      payload: {
        category: "fitness",
        frequency: "daily",
        name: "Gym session",
        selectedWeekdays: [1, 3, 5],
      },
      type: "habit.create",
    });

    expect(todayState.habits.map((habit) => habit.name)).toStrictEqual([
      "Habit 1",
    ]);
    expect(
      repository.habits
        .getHabits()
        .find((habit) => habit.name === "Gym session")
    ).toMatchObject({
      frequency: "daily",
      selectedWeekdays: [1, 3, 5],
    });
  });

  it("updates a habit category and returns refreshed state", () => {
    const repository = new TestRepository();
    const service = new AppApplicationService(
      repository,
      new FakeClock("2026-03-08", "2026-03-08T09:00:00.000Z")
    );

    const todayState = service.execute({
      payload: { category: "fitness", habitId: 1 },
      type: "habit.updateCategory",
    });

    expect(todayState.habits[0]?.category).toBe("fitness");
  });

  it("updates a habit frequency and returns refreshed state", () => {
    const repository = new TestRepository();
    const service = new AppApplicationService(
      repository,
      new FakeClock("2026-03-08", "2026-03-08T09:00:00.000Z")
    );

    const todayState = service.execute({
      payload: { frequency: "weekly", habitId: 1 },
      type: "habit.updateFrequency",
    });

    expect(todayState.habits[0]?.frequency).toBe("weekly");
  });

  it("returns category streaks in habit status patches", () => {
    const repository = new TestRepository();
    repository.streaks.savePersistedCategoryStreakStates([
      {
        bestStreak: 0,
        category: "productivity",
        currentStreak: 0,
        lastEvaluatedDate: "2026-03-07",
      },
    ]);
    const service = new AppApplicationService(
      repository,
      new FakeClock("2026-03-08", "2026-03-08T09:00:00.000Z")
    );

    const patch = service.execute({
      payload: { habitId: 1 },
      type: "habit.toggle",
    });

    expect(patch.categoryStreaks?.productivity).toStrictEqual({
      bestStreak: 1,
      category: "productivity",
      currentStreak: 1,
    });
  });

  it.each(["weekly", "monthly"] as const)(
    "allows %s habit progress to exceed the target count",
    (frequency) => {
      const repository = new TestRepository();
      const existingHabit = DEFAULT_HABIT;

      repository.saveHabit({
        ...existingHabit,
        frequency,
        targetCount: 2,
      });
      repository.history.ensureStatusRow("2026-03-08", 1);
      repository.history.setHabitProgress("2026-03-08", 1, 2);

      const service = new AppApplicationService(
        repository,
        new FakeClock("2026-03-08", "2026-03-08T09:00:00.000Z")
      );

      const patch = service.execute({
        payload: { habitId: 1 },
        type: "habit.incrementProgress",
      });

      expect(patch.habit).toMatchObject({
        completed: true,
        completedCount: 3,
        frequency,
        targetCount: 2,
      });
    }
  );

  it("preserves current progress when updating a habit target count", () => {
    const repository = new TestRepository();
    const existingHabit = DEFAULT_HABIT;

    repository.saveHabit({
      ...existingHabit,
      frequency: "weekly",
      targetCount: 3,
    });
    repository.setStatusForDate("2026-03-08", new Map([[1, true]]), "weekly");
    repository.history.adjustHabitProgress(
      "2026-03-08",
      1,
      1,
      "2026-03-08T09:00:00.000Z"
    );

    const service = new AppApplicationService(
      repository,
      new FakeClock("2026-03-08", "2026-03-08T09:00:00.000Z")
    );

    const todayState = service.execute({
      payload: { habitId: 1, targetCount: 4 },
      type: "habit.updateTargetCount",
    });

    expect(todayState.habits[0]).toMatchObject({
      completed: false,
      completedCount: 2,
      frequency: "weekly",
      targetCount: 4,
    });
  });

  it("carries forward current progress when changing a habit frequency", () => {
    const repository = new TestRepository();
    const existingHabit = DEFAULT_HABIT;

    repository.saveHabit({
      ...existingHabit,
      frequency: "weekly",
      targetCount: 3,
    });
    repository.setStatusForDate("2026-03-08", new Map([[1, true]]), "weekly");
    repository.history.adjustHabitProgress(
      "2026-03-08",
      1,
      1,
      "2026-03-08T09:00:00.000Z"
    );

    const service = new AppApplicationService(
      repository,
      new FakeClock("2026-03-08", "2026-03-08T09:00:00.000Z")
    );

    const todayState = service.execute({
      payload: { frequency: "monthly", habitId: 1, targetCount: 5 },
      type: "habit.updateFrequency",
    });

    expect(todayState.habits[0]).toMatchObject({
      completed: false,
      completedCount: 2,
      frequency: "monthly",
      targetCount: 5,
    });
  });

  it("caps progress to the new target when downgrading from daily to weekly with a lower target", () => {
    const repository = new TestRepository();
    const existingHabit = DEFAULT_HABIT;

    repository.saveHabit({
      ...existingHabit,
      frequency: "daily",
      targetCount: 1,
    });
    repository.setStatusForDate("2026-03-08", new Map([[1, true]]));

    const service = new AppApplicationService(
      repository,
      new FakeClock("2026-03-08", "2026-03-08T09:00:00.000Z")
    );

    const todayState = service.execute({
      payload: { frequency: "weekly", habitId: 1, targetCount: 1 },
      type: "habit.updateFrequency",
    });

    expect(todayState.habits[0]).toMatchObject({
      completed: true,
      completedCount: 1,
      frequency: "weekly",
      targetCount: 1,
    });
  });

  it("clears progress when switching from daily to weekly on a non-week-start day", () => {
    const repository = new TestRepository();
    const existingHabit = DEFAULT_HABIT;

    repository.saveHabit({
      ...existingHabit,
      frequency: "daily",
      targetCount: 1,
    });
    repository.setStatusForDate("2026-03-10", new Map([[1, true]]));

    const service = new AppApplicationService(
      repository,
      new FakeClock("2026-03-10", "2026-03-10T09:00:00.000Z")
    );

    const todayState = service.execute({
      payload: { frequency: "weekly", habitId: 1 },
      type: "habit.updateFrequency",
    });

    expect(todayState.habits[0]).toMatchObject({
      frequency: "weekly",
    });
  });

  it("uses the default target count when none is provided for the new frequency", () => {
    const repository = new TestRepository();
    const service = new AppApplicationService(
      repository,
      new FakeClock("2026-03-08", "2026-03-08T09:00:00.000Z")
    );

    const todayState = service.execute({
      payload: { frequency: "weekly", habitId: 1 },
      type: "habit.updateFrequency",
    });

    expect(todayState.habits[0]).toMatchObject({
      frequency: "weekly",
      targetCount: 1,
    });
  });

  it("keeps today's completion when the edited weekdays still include today", () => {
    const repository = new TestRepository();
    repository.setStatusForDate("2026-03-10", new Map([[1, true]]));
    const service = new AppApplicationService(
      repository,
      new FakeClock("2026-03-10", "2026-03-10T09:00:00.000Z")
    );

    const todayState = service.execute({
      payload: { habitId: 1, selectedWeekdays: [1, 2, 3] },
      type: "habit.updateWeekdays",
    });

    expect(todayState.habits[0]).toMatchObject({ completed: true, id: 1 });
  });

  it("removes a daily habit from today when its weekday schedule no longer includes today", () => {
    const repository = new TestRepository();
    repository.setStatusForDate("2026-03-10", new Map([[1, false]]));
    const service = new AppApplicationService(
      repository,
      new FakeClock("2026-03-10", "2026-03-10T09:00:00.000Z")
    );

    const todayState = service.execute({
      payload: { habitId: 1, selectedWeekdays: [1, 3, 5] },
      type: "habit.updateWeekdays",
    });

    expect(todayState.habits).toStrictEqual([]);
    expect(repository.habits.getHabitById(1)?.selectedWeekdays).toStrictEqual([
      1, 3, 5,
    ]);
    expect(
      repository.history.getHabitPeriodStatusesEndingInRange(
        "2026-03-10",
        "2026-03-10"
      )
    ).toStrictEqual([]);
  });

  it("ignores reorder payloads that do not match the active habit ids", () => {
    const repository = new TestRepository();
    repository.saveHabit({
      category: "fitness",
      createdAt: "2026-03-01T00:00:00.000Z",
      frequency: "daily",
      id: 2,
      isArchived: false,
      name: "Habit 2",
      sortOrder: 1,
    });

    const service = new AppApplicationService(
      repository,
      new FakeClock("2026-03-08", "2026-03-08T09:00:00.000Z")
    );

    const todayState = service.execute({
      payload: { habitIds: [1, 999] },
      type: "habit.reorder",
    });

    expect(todayState.habits.map((habit) => habit.id)).toStrictEqual([1, 2]);
  });

  it("restores an archived habit to the end of the active list", () => {
    const repository = new TestRepository();
    repository.saveHabit({
      category: "fitness",
      createdAt: "2026-03-01T00:00:00.000Z",
      frequency: "daily",
      id: 2,
      isArchived: true,
      name: "Habit 2",
      sortOrder: 1,
    });

    const service = new AppApplicationService(
      repository,
      new FakeClock("2026-03-08", "2026-03-08T09:00:00.000Z")
    );

    const todayState = service.execute({
      payload: { habitId: 2 },
      type: "habit.unarchive",
    });

    expect(todayState.habits.map((habit) => habit.id)).toStrictEqual([1, 2]);
    expect(
      repository.habits.getHabits().find((habit) => habit.id === 2)
    ).toMatchObject({
      isArchived: false,
      sortOrder: 1,
    });
  });
});

describe("habit pause", () => {
  it("pauses a habit, clears today's status, and excludes it from today", () => {
    const repository = new TestRepository();
    repository.setStatusForDate("2026-03-08", new Map([[1, true]]));
    const service = new AppApplicationService(
      repository,
      new FakeClock("2026-03-08", "2026-03-08T09:00:00.000Z")
    );

    const todayState = service.execute({
      payload: { habitId: 1 },
      type: "habit.pause",
    });

    expect(repository.habits.getHabitById(1)?.pausedAt).toBe(
      "2026-03-08T09:00:00.000Z"
    );
    expect(repository.habits.getPausePeriods()).toStrictEqual([
      {
        habitId: 1,
        pausedAt: "2026-03-08T09:00:00.000Z",
        resumedAt: null,
      },
    ]);
    expect(todayState.habits).toStrictEqual([]);
    expect(
      repository.history.getHabitPeriodStatusesEndingInRange(
        "2026-03-08",
        "2026-03-08"
      )
    ).toStrictEqual([]);
  });

  it("resumes a paused scheduled habit and recreates today's status row", () => {
    const repository = new TestRepository();
    const habit = DEFAULT_HABIT;

    repository.saveHabit({
      ...habit,
      pausedAt: "2026-03-08T08:00:00.000Z",
    });
    const service = new AppApplicationService(
      repository,
      new FakeClock("2026-03-08", "2026-03-08T09:00:00.000Z")
    );

    const todayState = service.execute({
      payload: { habitId: 1 },
      type: "habit.resume",
    });

    expect(repository.habits.getHabitById(1)?.pausedAt).toBeNull();
    expect(repository.habits.getPausePeriods()).toStrictEqual([
      {
        habitId: 1,
        pausedAt: "2026-03-08T08:00:00.000Z",
        resumedAt: "2026-03-08T09:00:00.000Z",
      },
    ]);
    expect(todayState.habits.map((item) => item.id)).toStrictEqual([1]);
    expect(todayState.habits[0]).toMatchObject({
      completed: false,
      completedCount: 0,
    });
  });

  it("keeps paused closed days neutral before resuming", () => {
    const repository = new TestRepository();
    const habit = DEFAULT_HABIT;

    repository.saveHabit({
      ...habit,
      pausedAt: "2026-03-06T09:00:00.000Z",
    });
    repository.streaks.savePersistedStreakState({
      availableFreezes: 0,
      bestStreak: 4,
      currentStreak: 4,
      lastEvaluatedDate: "2026-03-05",
    });
    repository.streaks.savePersistedHabitStreakStates([
      {
        bestStreak: 4,
        currentStreak: 4,
        habitId: 1,
        lastEvaluatedDate: "2026-03-05",
      },
    ]);
    const service = new AppApplicationService(
      repository,
      new FakeClock("2026-03-08", "2026-03-08T09:00:00.000Z")
    );

    const todayState = service.execute({
      payload: { habitId: 1 },
      type: "habit.resume",
    });

    expect(repository.streaks.getPersistedStreakState().currentStreak).toBe(4);
    expect(repository.getDailySummary("2026-03-06")).toBeUndefined();
    expect(todayState.habitStreaks?.[1]).toStrictEqual({
      bestStreak: 4,
      currentStreak: 4,
    });
  });

  it("uses closed pause periods when reading historical active days", () => {
    const repository = new TestRepository();
    const pauseService = new AppApplicationService(
      repository,
      new FakeClock("2026-03-06", "2026-03-06T09:00:00.000Z")
    );
    pauseService.execute({ payload: { habitId: 1 }, type: "habit.pause" });

    const resumeService = new AppApplicationService(
      repository,
      new FakeClock("2026-03-08", "2026-03-08T09:00:00.000Z")
    );
    resumeService.execute({ payload: { habitId: 1 }, type: "habit.resume" });

    expect(repository.habits.getPausePeriods()).toStrictEqual([
      {
        habitId: 1,
        pausedAt: "2026-03-06T09:00:00.000Z",
        resumedAt: "2026-03-08T09:00:00.000Z",
      },
    ]);
    expect(
      repository.history.getHabitsWithStatus("2026-03-05").map(({ id }) => id)
    ).toStrictEqual([1]);
    expect(repository.history.getHabitsWithStatus("2026-03-06")).toStrictEqual(
      []
    );
    expect(repository.history.getHabitsWithStatus("2026-03-07")).toStrictEqual(
      []
    );
    expect(
      repository.history.getHabitsWithStatus("2026-03-08").map(({ id }) => id)
    ).toStrictEqual([1]);
  });
});

describe("habit carryovers", () => {
  it("does not carry over a habit archived while unfinished", () => {
    const repository = new TestRepository();
    repository.saveHabit({
      ...DEFAULT_HABIT,
      id: 2,
      name: "Walk",
      sortOrder: 1,
    });
    repository.streaks.savePersistedStreakState({
      ...DEFAULT_STREAK,
      lastEvaluatedDate: "2026-03-07",
    });
    const service = new AppApplicationService(
      repository,
      new FakeClock("2026-03-08", "2026-03-08T09:00:00.000Z")
    );
    service.read({ type: "today.get" });
    service.execute({ payload: { habitId: 1 }, type: "habit.archive" });

    const nextDay = new AppApplicationService(
      repository,
      new FakeClock("2026-03-09", "2026-03-09T09:00:00.000Z")
    ).read({ type: "today.get" });

    expect(nextDay.habitCarryovers?.map(({ name }) => name)).toStrictEqual([
      "Walk",
    ]);
  });

  it("toggles carried-over habits without changing source-day progress", () => {
    const repository = new TestRepository();
    repository.setStatusForDate("2026-03-08", new Map([[1, false]]));
    repository.saveCarryover({
      completed: false,
      habitId: 1,
      sourceDate: "2026-03-08",
      targetDate: "2026-03-09",
    });

    const tomorrowService = new AppApplicationService(
      repository,
      new FakeClock("2026-03-09", "2026-03-09T09:00:00.000Z")
    );
    const tomorrow = tomorrowService.execute({
      payload: { habitId: 1, sourceDate: "2026-03-08" },
      type: "today.toggleCarryover",
    });

    expect(tomorrow.habitCarryovers).toMatchObject([
      {
        completed: true,
        id: 1,
        sourceDate: "2026-03-08",
      },
    ]);
    expect(repository.history.getHabitProgress("2026-03-08", 1)).toBe(0);
  });

  it("clears carryovers when undoing a rescheduled day", () => {
    const repository = new TestRepository();
    repository.setStatusForDate("2026-03-08", new Map([[1, false]]));
    const service = new AppApplicationService(
      repository,
      new FakeClock("2026-03-08", "2026-03-08T09:00:00.000Z")
    );
    repository.history.setDayStatus(
      "2026-03-08",
      "rescheduled",
      "2026-03-08T09:00:00.000Z"
    );
    repository.saveCarryover({
      completed: false,
      habitId: 1,
      sourceDate: "2026-03-08",
      targetDate: "2026-03-09",
    });

    const today = service.execute({
      payload: { kind: null },
      type: "today.setDayStatus",
    });

    expect(today.dayStatus).toBeNull();
    expect(
      repository.history.getHabitCarryoversForDate("2026-03-09")
    ).toHaveLength(0);
  });
});

describe("history retrieval", () => {
  it("returns the full settled history plus the current day preview", () => {
    const repository = new TestRepository();
    repository.saveHabit({
      category: "fitness",
      createdAt: "2026-01-01T00:00:00.000Z",
      frequency: "daily",
      id: 2,
      isArchived: true,
      name: "Archived habit",
      sortOrder: 1,
    });
    repository.streaks.savePersistedStreakState({
      ...DEFAULT_STREAK,
      lastEvaluatedDate: "2026-03-07",
    });
    repository.setStatusForDate(
      "2026-03-07",
      new Map([
        [1, true],
        [2, false],
      ])
    );
    repository.setStatusForDate(
      "2026-01-15",
      new Map([
        [1, true],
        [2, true],
      ])
    );
    repository.history.saveDailySummary({
      allCompleted: false,
      completedAt: null,
      date: "2026-03-07",
      dayStatus: null,
      freezeUsed: false,
      streakCountAfterDay: 2,
    });
    repository.history.saveDailySummary({
      allCompleted: true,
      completedAt: "2026-01-15T21:00:00.000Z",
      date: "2026-01-15",
      dayStatus: null,
      freezeUsed: false,
      streakCountAfterDay: 6,
    });
    repository.history.saveDailySummary({
      allCompleted: false,
      completedAt: null,
      date: "2025-04-01",
      dayStatus: null,
      freezeUsed: true,
      streakCountAfterDay: 3,
    });

    const service = new AppApplicationService(
      repository,
      new FakeClock("2026-03-08", "2026-03-08T09:00:00.000Z")
    );

    const history = service.read({ type: "history.summary" });

    expect(history.map((day) => day.date)).toStrictEqual([
      "2026-03-08",
      "2026-03-07",
      "2026-01-15",
      "2025-04-01",
    ]);
    const march7 = service.read({
      payload: { date: "2026-03-07" },
      type: "history.getDay",
    });
    expect(march7.habits.map((habit) => habit.name)).toStrictEqual([
      "Habit 1",
      "Archived habit",
    ]);
    expect(march7.summary.freezeUsed).toBeFalsy();
    expect(history[0]?.categoryProgress).toHaveLength(3);
  });

  it("limits history responses without dropping today's preview", () => {
    const repository = new TestRepository();
    repository.history.saveDailySummary({
      allCompleted: true,
      completedAt: "2026-03-07T21:00:00.000Z",
      date: "2026-03-07",
      dayStatus: null,
      freezeUsed: false,
      streakCountAfterDay: 4,
    });
    repository.history.saveDailySummary({
      allCompleted: false,
      completedAt: null,
      date: "2026-03-06",
      dayStatus: null,
      freezeUsed: false,
      streakCountAfterDay: 3,
    });

    const service = new AppApplicationService(
      repository,
      new FakeClock("2026-03-08", "2026-03-08T09:00:00.000Z")
    );

    const history = service.read({
      payload: { limit: 2 },
      type: "history.summary",
    });

    expect(history.map((day) => day.date)).toStrictEqual([
      "2026-03-08",
      "2026-03-07",
    ]);
  });

  it("keeps historical focus quota targets after later updates", () => {
    const repository = new TestRepository();
    repository.history.saveDailySummary({
      allCompleted: true,
      completedAt: "2026-03-07T21:00:00.000Z",
      date: "2026-03-07",
      dayStatus: null,
      freezeUsed: false,
      streakCountAfterDay: 4,
    });
    repository.focusSessions.insertSession({
      completedAt: "2026-03-07T09:30:00.000Z",
      completedDate: "2026-03-07",
      durationSeconds: 120 * 60,
      entryKind: "completed",
      startedAt: "2026-03-07T07:30:00.000Z",
      timerSessionId: "quota-history-1",
    });

    const service = new AppApplicationService(
      repository,
      new FakeClock("2026-03-07", "2026-03-07T09:00:00.000Z")
    );
    service.execute({
      payload: { frequency: "weekly", targetMinutes: 300 },
      type: "focusQuotaGoal.upsert",
    });

    const nextDayService = new AppApplicationService(
      repository,
      new FakeClock("2026-03-08", "2026-03-08T09:00:00.000Z")
    );
    nextDayService.execute({
      payload: { frequency: "weekly", targetMinutes: 480 },
      type: "focusQuotaGoal.upsert",
    });

    const [march7, march8] = ["2026-03-07", "2026-03-08"].map((date) =>
      nextDayService.read({ payload: { date }, type: "history.getDay" })
    );

    expect(march7?.focusQuotaGoals?.[0]).toMatchObject({
      completedMinutes: 120,
      targetMinutes: 300,
    });
    expect(march8?.focusQuotaGoals?.[0]).toMatchObject({
      targetMinutes: 480,
    });
  });

  it("rejects invalid focus quota targets instead of silently clamping them", () => {
    const repository = new TestRepository();
    const service = new AppApplicationService(
      repository,
      new FakeClock("2026-03-08", "2026-03-08T09:00:00.000Z")
    );

    expect(() =>
      service.execute({
        payload: { frequency: "weekly", targetMinutes: 20_000 },
        type: "focusQuotaGoal.upsert",
      })
    ).toThrow("upsertFocusQuotaGoal");
    expect(repository.focusQuotaGoals.getGoals()).toHaveLength(0);
  });

  it("keeps the full history path uncapped when no limit is provided", () => {
    const repository = new TestRepository();
    repository.streaks.savePersistedStreakState({
      ...DEFAULT_STREAK,
      lastEvaluatedDate: "2026-03-08",
    });

    for (let index = 0; index < 400; index += 1) {
      const date = new Date(Date.UTC(2025, 0, 1 + index))
        .toISOString()
        .slice(0, 10);
      const allCompleted = index % 2 === 0;
      const completedAt = allCompleted ? `${date}T21:00:00.000Z` : null;

      repository.history.saveDailySummary({
        allCompleted,
        completedAt,
        date,
        dayStatus: null,
        freezeUsed: index % 5 === 0,
        streakCountAfterDay: index + 1,
      });
    }

    const service = new AppApplicationService(
      repository,
      new FakeClock("2026-03-08", "2026-03-08T09:00:00.000Z")
    );

    const history = service.read({ type: "history.summary" });

    expect(history).toHaveLength(401);
    expect(history[1]?.date).toBe("2026-02-04");
    expect(history.at(-1)?.date).toBe("2025-01-01");
  });

  it("builds year summaries with today preview and no duplicate today row", () => {
    const repository = new TestRepository();
    repository.streaks.savePersistedStreakState({
      ...DEFAULT_STREAK,
      lastEvaluatedDate: "2026-03-09",
    });
    repository.history.saveDailySummary({
      allCompleted: true,
      completedAt: "2026-03-10T21:00:00.000Z",
      date: "2026-03-10",
      dayStatus: null,
      freezeUsed: false,
      streakCountAfterDay: 8,
    });
    repository.history.saveDailySummary({
      allCompleted: false,
      completedAt: null,
      date: "2026-03-09",
      dayStatus: null,
      freezeUsed: false,
      streakCountAfterDay: 7,
    });
    repository.history.saveDailySummary({
      allCompleted: true,
      completedAt: "2025-12-31T21:00:00.000Z",
      date: "2025-12-31",
      dayStatus: null,
      freezeUsed: false,
      streakCountAfterDay: 4,
    });
    repository.setStatusForDate("2026-03-09", new Map([[1, true]]));
    repository.focusSessions.insertSession({
      completedAt: "2026-03-09T09:30:00.000Z",
      completedDate: "2026-03-09",
      durationSeconds: 25 * 60,
      entryKind: "completed",
      startedAt: "2026-03-09T09:05:00.000Z",
      timerSessionId: "summary-year-focus",
    });

    const service = new AppApplicationService(
      repository,
      new FakeClock("2026-03-10", "2026-03-10T09:00:00.000Z")
    );

    const summary = service.read({
      payload: { year: 2026 },
      type: "history.summaryYear",
    });

    expect(summary.map((day) => day.date)).toStrictEqual([
      "2026-03-10",
      "2026-03-09",
    ]);
    expect(summary[1]?.focusMinutes).toBe(25);
    expect(summary[1]?.categoryProgress).toContainEqual({
      category: "productivity",
      completed: 1,
      progress: 100,
      total: 1,
    });
    expect(
      service.read({ payload: { year: 2024 }, type: "history.summaryYear" })
    ).toStrictEqual([]);
  });

  it("builds a weekly review overview for completed weeks", () => {
    const repository = new TestRepository();
    repository.saveHabit({
      category: "fitness",
      createdAt: "2026-03-01T00:00:00.000Z",
      frequency: "weekly",
      id: 2,
      isArchived: false,
      name: "Weekly stretch",
      sortOrder: 1,
    });
    repository.streaks.savePersistedStreakState({
      ...DEFAULT_STREAK,
      lastEvaluatedDate: "2026-03-08",
    });
    repository.history.saveDailySummary({
      allCompleted: true,
      completedAt: "2026-03-02T21:00:00.000Z",
      date: "2026-03-02",
      dayStatus: null,
      freezeUsed: false,
      streakCountAfterDay: 4,
    });
    repository.history.saveDailySummary({
      allCompleted: false,
      completedAt: null,
      date: "2026-03-03",
      dayStatus: null,
      freezeUsed: true,
      streakCountAfterDay: 4,
    });
    repository.setStatusForDate("2026-03-02", new Map([[1, true]]));
    repository.setStatusForDate(
      "2026-03-07",
      new Map([
        [1, true],
        [2, false],
      ]),
      "weekly"
    );

    const service = new AppApplicationService(
      repository,
      new FakeClock("2026-03-10", "2026-03-10T09:00:00.000Z")
    );

    const overview = service.read({ type: "weeklyReview.overview" });

    expect(overview.latestReview).not.toBeNull();
    expect(overview.latestReview?.weekStart).toBe("2026-03-02");
    expect(
      overview.latestReview?.habitMetrics.map((metric) => metric.name)
    ).toContain("Weekly stretch");
  });

  it("excludes archived habits from insights through the service path", () => {
    const repository = new TestRepository();
    repository.saveHabit({
      category: "fitness",
      createdAt: "2026-03-01T00:00:00.000Z",
      frequency: "daily",
      id: 2,
      isArchived: true,
      name: "Archived habit",
      selectedWeekdays: null,
      sortOrder: 0,
      targetCount: 1,
    });
    repository.setStatusForDate(
      "2026-03-09",
      new Map([
        [1, true],
        [2, true],
      ])
    );

    const service = new AppApplicationService(
      repository,
      new FakeClock("2026-03-10", "2026-03-10T09:00:00.000Z")
    );

    const dashboard = service.read({ type: "insights.dashboard" });

    expect(dashboard.summary.completed.value).toBe("1");
    expect(dashboard.habitLeaderboard.map((habit) => habit.name)).toStrictEqual(
      ["Habit 1"]
    );
  });
});

describe("focus sessions", () => {
  it("records a completed focus session", () => {
    const repository = new TestRepository();
    const service = new AppApplicationService(
      repository,
      new FakeClock("2026-03-08", "2026-03-08T09:00:00.000Z")
    );

    const focusSession = service.execute({
      payload: {
        completedAt: "2026-03-08T09:25:00.000Z",
        completedDate: "2026-03-08",
        durationSeconds: 1500,
        entryKind: "completed",
        startedAt: "2026-03-08T09:00:00.000Z",
        timerSessionId: "timer-session-1",
      },
      type: "focusSession.record",
    });

    expect(focusSession).toMatchObject({
      completedDate: "2026-03-08",
      durationSeconds: 1500,
      id: 1,
    });
    expect(service.read({ type: "focusSession.list" })).toHaveLength(1);
  });

  it("records focus session dates in the OS timezone", () => {
    const repository = new TestRepository();
    const service = new AppApplicationService(
      repository,
      new FakeClock("2026-03-09", "2026-03-08T09:00:00.000Z", "Asia/Singapore")
    );

    const focusSession = service.execute({
      payload: {
        completedAt: "2026-03-08T23:30:00.000Z",
        completedDate: "2026-03-08",
        durationSeconds: 1500,
        entryKind: "completed",
        startedAt: "2026-03-08T23:05:00.000Z",
        timerSessionId: "timer-session-timezone",
      },
      type: "focusSession.record",
    });

    expect(focusSession.completedDate).toBe("2026-03-09");
  });

  it("rejects invalid focus session payloads", () => {
    const service = new AppApplicationService(
      new TestRepository(),
      new FakeClock("2026-03-08", "2026-03-08T09:00:00.000Z")
    );

    expect(() =>
      service.execute({
        payload: {
          completedAt: "bad-timestamp",
          completedDate: "2026-03-08",
          durationSeconds: 1500,
          entryKind: "completed",
          startedAt: "2026-03-08T09:00:00.000Z",
          timerSessionId: "timer-session-invalid",
        } as CreateFocusSessionInput,
        type: "focusSession.record",
      })
    ).toThrow("ISO 8601");
  });
});

describe("transaction error handling", () => {
  it("rolls back the whole command when a later step fails", () => {
    const repository = new TestRepository();
    vi.spyOn(repository.habits, "reorderHabits").mockImplementation(() => {
      throw new Error("reorder failed");
    });
    const service = new AppApplicationService(
      repository,
      new FakeClock("2026-03-08", "2026-03-08T09:00:00.000Z")
    );

    expect(() =>
      service.execute({
        payload: { category: "productivity", frequency: "daily", name: "Read" },
        type: "habit.create",
      })
    ).toThrow();
    expect(repository.habits.getHabits().map(({ name }) => name)).toStrictEqual(
      ["Habit 1"]
    );
  });
});

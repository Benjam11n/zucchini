import {
  getSystemTimeZone,
  parseDateKey,
  toDateKeyInTimeZone,
} from "@/shared/domain/date-key";

// Category slots are fixed product-defined identities. Users can customize
// the display label, color, and icon for each slot.
export const HABIT_CATEGORY_SLOTS = [
  { value: "nutrition" },
  { value: "productivity" },
  { value: "fitness" },
] as const;

export type HabitCategory = (typeof HABIT_CATEGORY_SLOTS)[number]["value"];

export const HABIT_FREQUENCY_DEFINITIONS = [
  {
    label: "Daily",
    value: "daily",
  },
  {
    label: "Weekly",
    value: "weekly",
  },
  {
    label: "Monthly",
    value: "monthly",
  },
] as const;

export type HabitFrequency =
  (typeof HABIT_FREQUENCY_DEFINITIONS)[number]["value"];

export const HABIT_WEEKDAY_DEFINITIONS = [
  {
    label: "Sun",
    longLabel: "Sunday",
    value: 0,
  },
  {
    label: "Mon",
    longLabel: "Monday",
    value: 1,
  },
  {
    label: "Tue",
    longLabel: "Tuesday",
    value: 2,
  },
  {
    label: "Wed",
    longLabel: "Wednesday",
    value: 3,
  },
  {
    label: "Thu",
    longLabel: "Thursday",
    value: 4,
  },
  {
    label: "Fri",
    longLabel: "Friday",
    value: 5,
  },
  {
    label: "Sat",
    longLabel: "Saturday",
    value: 6,
  },
] as const;

export type HabitWeekday = (typeof HABIT_WEEKDAY_DEFINITIONS)[number]["value"];

export const DEFAULT_HABIT_CATEGORY: HabitCategory = "productivity";
export const DEFAULT_HABIT_FREQUENCY: HabitFrequency = "daily";

export interface Habit {
  category: HabitCategory;
  id: number;
  name: string;
  frequency: HabitFrequency;
  pausedAt: string | null;
  targetCount: number;
  selectedWeekdays: HabitWeekday[] | null;
  sortOrder: number;
  isArchived: boolean;
  createdAt: string;
}

export interface HabitPausePeriod {
  habitId: number;
  pausedAt: string;
  resumedAt: string | null;
}

export type HabitWithStatus = Habit & {
  completed: boolean;
  completedCount: number;
};

export interface HabitCategoryProgress {
  category: HabitCategory;
  completed: number;
  progress: number;
  total: number;
}

function isHabitCategory(value: string): value is HabitCategory {
  return HABIT_CATEGORY_SLOTS.some((definition) => definition.value === value);
}

function isHabitFrequency(value: string): value is HabitFrequency {
  return HABIT_FREQUENCY_DEFINITIONS.some(
    (definition) => definition.value === value
  );
}

export function normalizeHabitCategory(value: string): HabitCategory {
  return isHabitCategory(value) ? value : DEFAULT_HABIT_CATEGORY;
}

export function normalizeHabitFrequency(value: string): HabitFrequency {
  return isHabitFrequency(value) ? value : DEFAULT_HABIT_FREQUENCY;
}

export const MAX_HABIT_NAME_LENGTH = 120;

export const MAX_TARGET_COUNT = { daily: 1, monthly: 31, weekly: 7 };

export function normalizeHabitTargetCount(
  frequency: HabitFrequency,
  targetCount: number | null | undefined
): number {
  return Math.min(Math.max(targetCount ?? 1, 1), MAX_TARGET_COUNT[frequency]);
}

export function normalizeHabitWeekdays(
  weekdays: readonly number[] | null | undefined
): HabitWeekday[] | null {
  const selected = HABIT_WEEKDAY_DEFINITIONS.map(({ value }) => value).filter(
    (value) => weekdays?.includes(value)
  );

  // "Every day" and "no day" both mean the habit has no weekday limit.
  return selected.length === 0 ||
    selected.length === HABIT_WEEKDAY_DEFINITIONS.length
    ? null
    : selected;
}

export function isDailyHabit(habit: Pick<Habit, "frequency">): boolean {
  return habit.frequency === "daily";
}

export function isHabitPaused(habit: Pick<Habit, "pausedAt">): boolean {
  return habit.pausedAt !== null;
}

function toLocalDateKey(isoTimestamp: string): string {
  return toDateKeyInTimeZone(new Date(isoTimestamp), getSystemTimeZone());
}

/** Pauses start on the paused day and end on the resumed day. */
export function isHabitActiveOnDate(
  habit: Pick<Habit, "frequency" | "selectedWeekdays">,
  dateKey: string,
  pausePeriods: readonly Pick<HabitPausePeriod, "pausedAt" | "resumedAt">[]
): boolean {
  const isPaused = pausePeriods.some(
    ({ pausedAt, resumedAt }) =>
      dateKey >= toLocalDateKey(pausedAt) &&
      (resumedAt === null || dateKey < toLocalDateKey(resumedAt))
  );
  if (isPaused) {
    return false;
  }

  return (
    habit.frequency !== "daily" ||
    habit.selectedWeekdays === null ||
    habit.selectedWeekdays.some(
      (weekday) => weekday === parseDateKey(dateKey).getDay()
    )
  );
}

export function getHabitCategoryProgress(
  habits: readonly HabitWithStatus[]
): HabitCategoryProgress[] {
  return HABIT_CATEGORY_SLOTS.map(({ value }) => {
    const habitsInCategory = habits.filter((habit) => habit.category === value);
    const completed = habitsInCategory.filter(
      (habit) => habit.completed
    ).length;
    const total = habitsInCategory.length;

    return {
      category: value,
      completed,
      progress: total === 0 ? 0 : Math.round((completed / total) * 100),
      total,
    };
  });
}

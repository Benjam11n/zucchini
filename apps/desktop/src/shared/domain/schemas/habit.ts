import { z } from "zod";

import { MAX_HABIT_NAME_LENGTH } from "@/shared/domain/habit";
import { HABIT_CATEGORY_ICON_VALUES } from "@/shared/domain/settings";

export const habitIdSchema = z.number().int().positive();

export const habitNameSchema = z
  .string()
  .trim()
  .min(1, "Habit names cannot be empty.")
  .max(
    MAX_HABIT_NAME_LENGTH,
    `Habit names must be ${MAX_HABIT_NAME_LENGTH} characters or fewer.`
  );

export const habitCategorySchema = z.enum([
  "nutrition",
  "productivity",
  "fitness",
]);

const categoryLabelError =
  "Category labels must be between 1 and 24 characters.";
const habitCategoryMetadataSchema = z.strictObject({
  color: z.string().regex(/^#[0-9a-f]{6}$/iu, {
    error: "Category colors must use #RRGGBB format.",
  }),
  icon: z.enum(HABIT_CATEGORY_ICON_VALUES, {
    error: "Category icons must use a supported icon id.",
  }),
  label: z
    .string()
    .trim()
    .min(1, { error: categoryLabelError })
    .max(24, { error: categoryLabelError }),
});

export const habitCategoryPreferencesSchema = z.strictObject({
  fitness: habitCategoryMetadataSchema,
  nutrition: habitCategoryMetadataSchema,
  productivity: habitCategoryMetadataSchema,
});

export const habitFrequencySchema = z.enum(["daily", "weekly", "monthly"]);

export const habitTargetCountSchema = z.number().int().min(1).max(31);

const habitWeekdaySchema = z.union([
  z.literal(0),
  z.literal(1),
  z.literal(2),
  z.literal(3),
  z.literal(4),
  z.literal(5),
  z.literal(6),
]);

export const habitWeekdaysSchema = z
  .array(habitWeekdaySchema)
  .max(7)
  .refine((weekdays) => new Set(weekdays).size === weekdays.length, {
    error: "Habit weekdays cannot contain duplicates.",
  });

export const reorderHabitIdsSchema = z
  .array(habitIdSchema)
  .refine((habitIds) => new Set(habitIds).size === habitIds.length, {
    error: "Habit reorder payload cannot contain duplicate ids.",
  });

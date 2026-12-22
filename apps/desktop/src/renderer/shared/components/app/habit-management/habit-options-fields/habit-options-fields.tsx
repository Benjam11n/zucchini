import { Minus, Plus } from "lucide-react";
import type { ComponentProps, ReactNode } from "react";

import { getHabitCategoryPresentation } from "@/renderer/shared/components/app/habit-category/lib/presentation";
import { Button } from "@/renderer/shared/components/ui/button";
import { cn } from "@/renderer/shared/lib/class-names";
import { useHabitCategoryPreferences } from "@/renderer/shared/providers/habit-category-preferences";
import {
  HABIT_CATEGORY_SLOTS,
  HABIT_FREQUENCY_DEFINITIONS,
  HABIT_WEEKDAY_DEFINITIONS,
  MAX_TARGET_COUNT,
  normalizeHabitWeekdays,
} from "@/shared/domain/habit";
import type {
  Habit,
  HabitCategory,
  HabitFrequency,
  HabitWeekday,
} from "@/shared/domain/habit";

const EVERY_WEEKDAY = HABIT_WEEKDAY_DEFINITIONS.map(({ value }) => value);

function Field({ children, label }: { children: ReactNode; label: string }) {
  return (
    <fieldset>
      <legend className="mb-2 text-xs font-medium text-muted-foreground">
        {label}
      </legend>
      <div className="flex flex-wrap items-center gap-1.5">{children}</div>
    </fieldset>
  );
}

function ChoiceButton({
  isSelected,
  ...props
}: ComponentProps<"button"> & { isSelected: boolean }) {
  return (
    <button
      aria-pressed={isSelected}
      className={cn(
        "flex shrink-0 items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] transition-colors outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
        isSelected
          ? "border-primary bg-primary text-primary-foreground"
          : "border-border/60 text-muted-foreground hover:border-border hover:text-foreground"
      )}
      type="button"
      {...props}
    />
  );
}

interface HabitOptionsFieldsProps {
  onCategoryChange: (category: HabitCategory) => void;
  onFrequencyChange: (frequency: HabitFrequency) => void;
  onTargetCountChange: (targetCount: number) => void;
  onWeekdaysChange: (selectedWeekdays: HabitWeekday[] | null) => void;
  options: Pick<
    Habit,
    "category" | "frequency" | "selectedWeekdays" | "targetCount"
  >;
}

export function HabitOptionsFields({
  onCategoryChange,
  onFrequencyChange,
  onTargetCountChange,
  onWeekdaysChange,
  options: { category, frequency, selectedWeekdays, targetCount },
}: HabitOptionsFieldsProps) {
  const categoryPreferences = useHabitCategoryPreferences();
  const weekdays = selectedWeekdays ?? EVERY_WEEKDAY;

  return (
    <div className="grid gap-3 md:grid-cols-2">
      <Field label="Category">
        {HABIT_CATEGORY_SLOTS.map(({ value }) => {
          const {
            accentTextColor,
            color,
            icon: Icon,
            label,
            selectedTextColor,
          } = getHabitCategoryPresentation(value, categoryPreferences);
          const isSelected = value === category;

          return (
            <ChoiceButton
              isSelected={isSelected}
              key={value}
              onClick={() => onCategoryChange(value)}
              style={
                isSelected
                  ? {
                      backgroundColor: color,
                      borderColor: color,
                      color: selectedTextColor,
                    }
                  : undefined
              }
            >
              <Icon
                className="size-3"
                style={isSelected ? undefined : { color: accentTextColor }}
              />
              {label}
            </ChoiceButton>
          );
        })}
      </Field>

      <Field label="Frequency">
        {HABIT_FREQUENCY_DEFINITIONS.map(({ label, value }) => (
          <ChoiceButton
            isSelected={value === frequency}
            key={value}
            onClick={() => onFrequencyChange(value)}
          >
            {label}
          </ChoiceButton>
        ))}
      </Field>

      {frequency === "daily" ? (
        <Field label="Applies on">
          {HABIT_WEEKDAY_DEFINITIONS.map(({ label, longLabel, value }) => {
            const isSelected = weekdays.includes(value);

            return (
              <ChoiceButton
                isSelected={isSelected}
                key={value}
                onClick={() => {
                  const nextWeekdays = isSelected
                    ? weekdays.filter((weekday) => weekday !== value)
                    : [...weekdays, value];
                  if (nextWeekdays.length > 0) {
                    onWeekdaysChange(normalizeHabitWeekdays(nextWeekdays));
                  }
                }}
                title={longLabel}
              >
                {label}
              </ChoiceButton>
            );
          })}
        </Field>
      ) : (
        <Field label="Goal">
          <Button
            aria-label={`Decrease target count for ${frequency} habit`}
            disabled={targetCount <= 1}
            onClick={() => onTargetCountChange(targetCount - 1)}
            size="icon-sm"
            type="button"
            variant="outline"
          >
            <Minus className="size-3.5" />
          </Button>
          <output className="w-8 text-center text-sm font-semibold tabular-nums">
            {targetCount}
          </output>
          <Button
            aria-label={`Increase target count for ${frequency} habit`}
            disabled={targetCount >= MAX_TARGET_COUNT[frequency]}
            onClick={() => onTargetCountChange(targetCount + 1)}
            size="icon-sm"
            type="button"
            variant="outline"
          >
            <Plus className="size-3.5" />
          </Button>
        </Field>
      )}
    </div>
  );
}

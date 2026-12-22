import type { HTMLAttributes, ReactNode } from "react";

import {
  HABIT_ROW_BASE_CLASSNAME,
  HABIT_ROW_CONTENT_INTERACTION_CLASSNAME,
  HABIT_ROW_INTERACTIVE_CLASSNAME,
  HABIT_ROW_MOTION_CLASSNAME,
} from "@/renderer/shared/components/app/habit-management/lib/habit-row-interaction";
import { Checkbox } from "@/renderer/shared/components/ui/checkbox";
import { Tooltip } from "@/renderer/shared/components/ui/tooltip";
import { cn } from "@/renderer/shared/lib/class-names";
import { useHabitCategoryPreferences } from "@/renderer/shared/providers/habit-category-preferences";
import type { HabitWithStatus } from "@/shared/domain/habit";
import type { HabitStreak } from "@/shared/domain/habit-streak";

/** Makes a row part of the keyboard navigation of the Today page. */
export type KeyboardRowProps = Pick<
  HTMLAttributes<HTMLElement>,
  | "onBlur"
  | "onFocus"
  | "onKeyDown"
  | "onMouseEnter"
  | "onMouseLeave"
  | "tabIndex"
> & { "data-keyboard-row": string };

interface HabitListItemProps {
  disabled?: boolean;
  habit: Pick<HabitWithStatus, "category" | "completed" | "id" | "name">;
  inputId?: string;
  keyboardRowProps?: KeyboardRowProps | undefined;
  onToggle?: () => void;
  readOnly?: boolean;
  streak?: HabitStreak | undefined;
  trailingActions?: ReactNode;
}

const formatDays = (days: number) => `${days} ${days === 1 ? "day" : "days"}`;

function HabitStreakLabel({ bestStreak, currentStreak }: HabitStreak) {
  const label = `Current streak ${formatDays(currentStreak)}. Best streak ${formatDays(bestStreak)}.`;

  return (
    <Tooltip content={label}>
      <span
        aria-label={label}
        className={cn(
          "shrink-0 cursor-help text-xs font-medium tabular-nums",
          currentStreak >= bestStreak ? "text-secondary" : "text-primary"
        )}
        role="img"
      >
        {currentStreak}d
      </span>
    </Tooltip>
  );
}

export function HabitListItem({
  disabled = false,
  habit,
  inputId = `habit-${habit.id}`,
  keyboardRowProps,
  onToggle,
  readOnly = false,
  streak,
  trailingActions,
}: HabitListItemProps) {
  const { color } = useHabitCategoryPreferences()[habit.category];
  const canHover = !(habit.completed || disabled || readOnly);

  return (
    <label
      className={cn(
        "flex items-center gap-3 px-3 py-2.5",
        HABIT_ROW_BASE_CLASSNAME,
        HABIT_ROW_MOTION_CLASSNAME,
        canHover && HABIT_ROW_INTERACTIVE_CLASSNAME,
        canHover && "motion-safe:hover:-translate-y-0.5",
        habit.completed && "text-muted-foreground/50",
        disabled && "opacity-55"
      )}
      {...keyboardRowProps}
    >
      <Checkbox
        aria-readonly={readOnly}
        checked={habit.completed}
        className="size-4 shrink-0 rounded-full border-2 transition-all duration-200 group-hover:scale-110 group-active:scale-90"
        disabled={disabled}
        id={inputId}
        onCheckedChange={() => {
          if (!readOnly) {
            onToggle?.();
          }
        }}
        style={{
          borderColor: color,
          ...(habit.completed ? { backgroundColor: color, color: "#fff" } : {}),
        }}
        tabIndex={readOnly ? -1 : undefined}
      />
      <span
        className={cn(
          "min-w-0 flex-1 text-sm leading-snug break-words",
          canHover && HABIT_ROW_CONTENT_INTERACTION_CLASSNAME,
          habit.completed && "line-through decoration-muted-foreground/30"
        )}
      >
        {habit.name}
      </span>
      {streak && streak.currentStreak > 0 ? (
        <HabitStreakLabel {...streak} />
      ) : null}
      {trailingActions}
    </label>
  );
}

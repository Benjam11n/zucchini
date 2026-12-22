import { Minus, Plus } from "lucide-react";

import { GoalProgress } from "@/renderer/features/today/components/goal-progress/goal-progress";
import { getHabitCategoryPresentation } from "@/renderer/shared/components/app/habit-category/lib/presentation";
import {
  HABIT_ROW_BASE_CLASSNAME,
  HABIT_ROW_CONTENT_INTERACTION_CLASSNAME,
  HABIT_ROW_INTERACTIVE_CLASSNAME,
  HABIT_ROW_MOTION_CLASSNAME,
} from "@/renderer/shared/components/app/habit-management/lib/habit-row-interaction";
import { Button } from "@/renderer/shared/components/ui/button";
import type { KeyboardRowProps } from "@/renderer/shared/components/ui/habit-list-item";
import { cn } from "@/renderer/shared/lib/class-names";
import { useHabitCategoryPreferences } from "@/renderer/shared/providers/habit-category-preferences";
import type { HabitWithStatus } from "@/shared/domain/habit";

interface PeriodicHabitListItemProps {
  habit: HabitWithStatus;
  keyboardRowProps?: KeyboardRowProps | undefined;
  onChangeProgress?: ((habitId: number, change: -1 | 1) => void) | undefined;
}

export function PeriodicHabitListItem({
  habit,
  keyboardRowProps,
  onChangeProgress,
}: PeriodicHabitListItemProps) {
  const { completed, completedCount, id, name, targetCount } = habit;
  const {
    accentTextColor,
    color,
    icon: Icon,
    selectedTextColor,
  } = getHabitCategoryPresentation(
    habit.category,
    useHabitCategoryPreferences()
  );
  const isInteractive = Boolean(onChangeProgress) && !completed;

  return (
    <div
      className={cn(
        "flex items-center gap-2 px-2.5 py-2",
        HABIT_ROW_BASE_CLASSNAME,
        HABIT_ROW_MOTION_CLASSNAME,
        completed && "bg-muted/15 text-muted-foreground/65",
        isInteractive && HABIT_ROW_INTERACTIVE_CLASSNAME
      )}
      {...keyboardRowProps}
    >
      {onChangeProgress ? (
        <div className="flex shrink-0 items-center gap-1.5">
          <Button
            aria-label={`Increase progress for ${name}`}
            className={cn(completed && "habit-completion-pop")}
            onClick={() => onChangeProgress(id, 1)}
            size="icon-xs"
            style={
              completed
                ? {
                    backgroundColor: color,
                    borderColor: color,
                    color: selectedTextColor,
                  }
                : undefined
            }
            type="button"
            variant="outline"
          >
            <Plus className="size-3" />
          </Button>
          <Button
            aria-label={`Decrease progress for ${name}`}
            className="opacity-20 group-hover:opacity-60 hover:opacity-100! focus-visible:opacity-100 disabled:opacity-0"
            disabled={completedCount === 0}
            onClick={() => onChangeProgress(id, -1)}
            size="icon-xs"
            type="button"
            variant="ghost"
          >
            <Minus className="size-3" />
          </Button>
        </div>
      ) : null}

      <Icon
        className="size-3.5 shrink-0 opacity-70 group-hover:opacity-100"
        style={{ color: accentTextColor }}
      />
      <span
        className={cn(
          "min-w-0 flex-1 truncate text-sm",
          completed && "line-through decoration-muted-foreground/30",
          isInteractive && HABIT_ROW_CONTENT_INTERACTION_CLASSNAME
        )}
      >
        {name}
      </span>
      <GoalProgress
        color={color}
        completed={completedCount}
        target={targetCount}
      />
    </div>
  );
}

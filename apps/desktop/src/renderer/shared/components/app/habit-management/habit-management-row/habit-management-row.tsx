import {
  Archive,
  ArrowDown,
  ArrowUp,
  GripVertical,
  Pause,
  Play,
} from "lucide-react";
import type { ComponentProps } from "react";

import { getHabitCategoryPresentation } from "@/renderer/shared/components/app/habit-category/lib/presentation";
import { HabitOptionsFields } from "@/renderer/shared/components/app/habit-management/habit-options-fields/habit-options-fields";
import { getHabitCadenceSummary } from "@/renderer/shared/components/app/habit-management/lib/habit-cadence-summary";
import { Button } from "@/renderer/shared/components/ui/button";
import { ConfirmIconButton } from "@/renderer/shared/components/ui/confirm-icon-button";
import { Input } from "@/renderer/shared/components/ui/input";
import { Label } from "@/renderer/shared/components/ui/label";
import { useHabitCategoryPreferences } from "@/renderer/shared/providers/habit-category-preferences";
import type { RunTodayCommand } from "@/shared/contracts/ipc/app-command-registry";
import { MAX_HABIT_NAME_LENGTH } from "@/shared/domain/habit";
import type { Habit } from "@/shared/domain/habit";

function HabitDetails({
  habit,
  onCommand,
}: {
  habit: Habit;
  onCommand: RunTodayCommand;
}) {
  const habitId = habit.id;

  const rename = (input: HTMLInputElement) => {
    const name = input.value.trim();
    if (name === "") {
      input.value = habit.name;
    } else if (name !== habit.name) {
      void onCommand({ payload: { habitId, name }, type: "habit.rename" });
    }
  };

  return (
    <div className="grid gap-4 border-t border-border/60 px-3 py-3 sm:px-4">
      <div className="grid gap-2">
        <Label
          className="text-xs font-medium text-muted-foreground"
          htmlFor={`habit-name-${habitId}`}
        >
          Name
        </Label>
        <Input
          defaultValue={habit.name}
          id={`habit-name-${habitId}`}
          maxLength={MAX_HABIT_NAME_LENGTH}
          onBlur={(event) => rename(event.currentTarget)}
          onKeyDown={(event) => {
            if (event.key === "Enter") {
              event.currentTarget.blur();
            }
          }}
        />
      </div>

      <HabitOptionsFields
        onCategoryChange={(category) =>
          void onCommand({
            payload: { category, habitId },
            type: "habit.updateCategory",
          })
        }
        onFrequencyChange={(frequency) =>
          void onCommand({
            payload: { frequency, habitId, targetCount: habit.targetCount },
            type: "habit.updateFrequency",
          })
        }
        onTargetCountChange={(targetCount) =>
          void onCommand({
            payload: { habitId, targetCount },
            type: "habit.updateTargetCount",
          })
        }
        onWeekdaysChange={(selectedWeekdays) =>
          void onCommand({
            payload: { habitId, selectedWeekdays },
            type: "habit.updateWeekdays",
          })
        }
        options={habit}
      />
    </div>
  );
}

interface HabitManagementRowProps {
  dragHandleProps: Pick<ComponentProps<"button">, "onDragEnd" | "onDragStart">;
  habit: Habit;
  isExpanded: boolean;
  onArchive: () => void;
  onCommand: RunTodayCommand;
  onExpandedChange: (isExpanded: boolean) => void;
  onMoveDown: (() => void) | undefined;
  onMoveUp: (() => void) | undefined;
}

export function HabitManagementRow({
  dragHandleProps,
  habit,
  isExpanded,
  onArchive,
  onCommand,
  onExpandedChange,
  onMoveDown,
  onMoveUp,
}: HabitManagementRowProps) {
  const { color, label, selectedTextColor } = getHabitCategoryPresentation(
    habit.category,
    useHabitCategoryPreferences()
  );
  const PauseIcon = habit.pausedAt ? Play : Pause;

  return (
    <div className="overflow-hidden rounded-xl border border-border/70 bg-muted/20">
      <div className="flex items-center gap-1 p-2">
        <button
          aria-expanded={isExpanded}
          aria-label={`Edit ${habit.name}`}
          className="flex min-w-0 flex-1 items-center gap-2 rounded-lg px-3 py-1.5 text-left transition-colors outline-none hover:bg-muted/25 focus-visible:ring-3 focus-visible:ring-ring/50"
          onClick={() => onExpandedChange(!isExpanded)}
          type="button"
        >
          <span className="min-w-0 flex-1 truncate text-sm">{habit.name}</span>
          <span
            className="max-w-32 shrink-0 truncate rounded-full px-2 py-0.5 text-[0.68rem] font-medium"
            style={{ backgroundColor: color, color: selectedTextColor }}
          >
            {label}
          </span>
          <span className="truncate text-xs text-muted-foreground">
            {getHabitCadenceSummary(habit)}
          </span>
          {habit.pausedAt ? (
            <span className="shrink-0 rounded-full border border-border/70 px-2 py-0.5 text-[0.68rem] font-medium text-muted-foreground">
              Paused
            </span>
          ) : null}
        </button>

        <Button
          aria-label={`Drag to reorder ${habit.name}`}
          className="cursor-grab active:cursor-grabbing"
          draggable
          size="icon-sm"
          type="button"
          variant="ghost"
          {...dragHandleProps}
        >
          <GripVertical className="size-3.5" />
        </Button>
        <Button
          aria-label={`Move ${habit.name} up`}
          disabled={!onMoveUp}
          onClick={onMoveUp}
          size="icon-sm"
          type="button"
          variant="ghost"
        >
          <ArrowUp className="size-3.5" />
        </Button>
        <Button
          aria-label={`Move ${habit.name} down`}
          disabled={!onMoveDown}
          onClick={onMoveDown}
          size="icon-sm"
          type="button"
          variant="ghost"
        >
          <ArrowDown className="size-3.5" />
        </Button>
        <Button
          aria-label={`${habit.pausedAt ? "Resume" : "Pause"} ${habit.name}`}
          onClick={() =>
            void onCommand({
              payload: { habitId: habit.id },
              type: habit.pausedAt ? "habit.resume" : "habit.pause",
            })
          }
          size="icon-sm"
          title="Paused habits do not count as missed and do not affect streaks."
          type="button"
          variant="ghost"
        >
          <PauseIcon className="size-3.5" />
        </Button>
        <ConfirmIconButton
          icon={Archive}
          label={`Archive ${habit.name}`}
          onConfirm={onArchive}
        />
      </div>

      {isExpanded ? <HabitDetails habit={habit} onCommand={onCommand} /> : null}
    </div>
  );
}

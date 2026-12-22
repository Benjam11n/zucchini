import { ArrowDownAZ } from "lucide-react";
import { useState } from "react";
import type { DragEvent } from "react";

import { HabitManagementRow } from "@/renderer/shared/components/app/habit-management/habit-management-row/habit-management-row";
import {
  moveHabit,
  sortHabitsByCategory,
} from "@/renderer/shared/components/app/habit-management/lib/reorder-habits";
import type { DropPosition } from "@/renderer/shared/components/app/habit-management/lib/reorder-habits";
import { NewHabitForm } from "@/renderer/shared/components/app/habit-management/new-habit-form/new-habit-form";
import { Button } from "@/renderer/shared/components/ui/button";
import {
  UNDO_TIMEOUT_MS,
  UndoNotice,
} from "@/renderer/shared/components/ui/undo-notice";
import type { UndoableAction } from "@/renderer/shared/components/ui/undo-notice";
import { useTemporaryState } from "@/renderer/shared/hooks/use-temporary-state";
import { cn } from "@/renderer/shared/lib/class-names";
import type { RunTodayCommand } from "@/shared/contracts/ipc/app-command-registry";
import { HABIT_FREQUENCY_DEFINITIONS } from "@/shared/domain/habit";
import type { Habit } from "@/shared/domain/habit";

interface DragState {
  habit: Habit;
  target: { habitId: number; position: DropPosition } | null;
}

interface HabitManagementContentProps {
  habits: Habit[];
  onCommand: RunTodayCommand;
}

export function HabitManagementContent({
  habits,
  onCommand,
}: HabitManagementContentProps) {
  const [drag, setDrag] = useState<DragState | null>(null);
  const [expandedHabitId, setExpandedHabitId] = useState<number | null>(null);
  const [undoableAction, setUndoableAction] =
    useTemporaryState<UndoableAction>(UNDO_TIMEOUT_MS);

  const saveOrder = (orderedHabits: Habit[]) =>
    onCommand({
      payload: { habitIds: orderedHabits.map(({ id }) => id) },
      type: "habit.reorder",
    });

  const autoSort = async () => {
    if (await saveOrder(sortHabitsByCategory(habits))) {
      setUndoableAction({
        message: "Grouped habits by category order.",
        undo: () => void saveOrder(habits),
      });
    }
  };

  const archive = async ({ id: habitId, name }: Habit) => {
    if (await onCommand({ payload: { habitId }, type: "habit.archive" })) {
      setUndoableAction({
        message: `Archived ${name}`,
        undo: () =>
          void onCommand({ payload: { habitId }, type: "habit.unarchive" }),
      });
    }
  };

  const dragOver = (event: DragEvent, habit: Habit) => {
    // Habits only move within their own section.
    if (drag?.habit.frequency !== habit.frequency) {
      return;
    }

    event.preventDefault();
    const { height, top } = event.currentTarget.getBoundingClientRect();
    setDrag({
      ...drag,
      target: {
        habitId: habit.id,
        position: event.clientY < top + height / 2 ? "before" : "after",
      },
    });
  };

  const drop = () => {
    if (drag?.target) {
      const { habitId, position } = drag.target;
      void saveOrder(moveHabit(habits, drag.habit.id, habitId, position));
    }
    setDrag(null);
  };

  return (
    <div className="grid gap-4">
      <NewHabitForm onCommand={onCommand} />

      <Button
        className="justify-self-end"
        onClick={autoSort}
        type="button"
        variant="outline"
      >
        <ArrowDownAZ className="size-4" />
        Auto sort
      </Button>
      <UndoNotice
        action={undoableAction}
        onClose={() => setUndoableAction(null)}
      />

      {HABIT_FREQUENCY_DEFINITIONS.map(({ label, value }) => {
        const sectionHabits = habits.filter(
          ({ frequency }) => frequency === value
        );
        if (sectionHabits.length === 0) {
          return null;
        }

        return (
          <section className="grid gap-2" key={value}>
            <div className="flex items-baseline gap-2 px-1">
              <h3 className="text-sm font-semibold">{label}</h3>
              <span className="text-xs text-muted-foreground">
                {sectionHabits.length}
              </span>
            </div>
            {sectionHabits.map((habit, index) => {
              const previousHabit = sectionHabits[index - 1];
              const nextHabit = sectionHabits[index + 1];
              const dropPosition =
                drag?.target?.habitId === habit.id
                  ? drag.target.position
                  : null;

              return (
                <div
                  className={cn(
                    "rounded-xl",
                    drag?.habit.id === habit.id && "opacity-55",
                    dropPosition === "before" &&
                      "shadow-[0_-2px_0_var(--primary)]",
                    dropPosition === "after" &&
                      "shadow-[0_2px_0_var(--primary)]"
                  )}
                  key={habit.id}
                  onDragOver={(event) => dragOver(event, habit)}
                  onDrop={drop}
                >
                  <HabitManagementRow
                    dragHandleProps={{
                      onDragEnd: () => setDrag(null),
                      onDragStart: (event) => {
                        event.dataTransfer.effectAllowed = "move";
                        setDrag({ habit, target: null });
                      },
                    }}
                    habit={habit}
                    isExpanded={habit.id === expandedHabitId}
                    onArchive={() => void archive(habit)}
                    onCommand={onCommand}
                    onExpandedChange={(isExpanded) =>
                      setExpandedHabitId(isExpanded ? habit.id : null)
                    }
                    onMoveDown={
                      nextHabit &&
                      (() =>
                        void saveOrder(
                          moveHabit(habits, habit.id, nextHabit.id, "after")
                        ))
                    }
                    onMoveUp={
                      previousHabit &&
                      (() =>
                        void saveOrder(
                          moveHabit(
                            habits,
                            habit.id,
                            previousHabit.id,
                            "before"
                          )
                        ))
                    }
                  />
                </div>
              );
            })}
          </section>
        );
      })}
    </div>
  );
}

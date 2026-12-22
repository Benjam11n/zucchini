import type { HabitManagementListProps } from "../habit-management-list/habit-management-list";
import { HabitRowEditor } from "../habit-row-editor/habit-row-editor";
import { HABIT_DRAG_DATA_TYPE } from "../lib/habit-drag-data";
import { getHabitDropPosition } from "../lib/habit-drag-utils";

interface HabitManagementListItemProps {
  dragState: HabitManagementListProps["dragState"];
  expandedHabitId: number | null;
  habit: HabitManagementListProps["habits"][number];
  sectionHabits: HabitManagementListProps["habits"];
  index: number;
  onArchiveHabit: HabitManagementListProps["onArchiveHabit"];
  onDragStateChange: HabitManagementListProps["onDragStateChange"];
  onDrop: HabitManagementListProps["onDrop"];
  onExpandedHabitChange: HabitManagementListProps["onExpandedHabitChange"];
  onPauseHabit: HabitManagementListProps["onPauseHabit"];
  onRenameHabit: HabitManagementListProps["onRenameHabit"];
  onReorderHabits: HabitManagementListProps["onReorderHabits"];
  onResumeHabit: HabitManagementListProps["onResumeHabit"];
  onUpdateHabitCategory: HabitManagementListProps["onUpdateHabitCategory"];
  onUpdateHabitFrequency: HabitManagementListProps["onUpdateHabitFrequency"];
  onUpdateHabitTargetCount: HabitManagementListProps["onUpdateHabitTargetCount"];
  onUpdateHabitWeekdays: HabitManagementListProps["onUpdateHabitWeekdays"];
}

export function HabitManagementListItem({
  dragState,
  expandedHabitId,
  habit,
  sectionHabits,
  index,
  onArchiveHabit,
  onDragStateChange,
  onDrop,
  onExpandedHabitChange,
  onPauseHabit,
  onRenameHabit,
  onReorderHabits,
  onResumeHabit,
  onUpdateHabitCategory,
  onUpdateHabitFrequency,
  onUpdateHabitTargetCount,
  onUpdateHabitWeekdays,
}: HabitManagementListItemProps) {
  return (
    <HabitRowEditor
      dragState={dragState}
      habit={habit}
      habits={sectionHabits}
      index={index}
      isExpanded={expandedHabitId === habit.id}
      onArchiveHabit={(habitId) =>
        onArchiveHabit(habitId, habit.name, habit.frequency, index)
      }
      onDragEnd={() => {
        onDragStateChange(null);
      }}
      onDragOver={(event) => {
        event.preventDefault();
        if (!dragState) {
          return;
        }

        const draggedHabit = sectionHabits.find(
          (candidate) => candidate.id === dragState.draggedHabitId
        );

        if (!draggedHabit || draggedHabit.frequency !== habit.frequency) {
          return;
        }

        onDragStateChange({
          ...dragState,
          overHabitId: habit.id,
          position: getHabitDropPosition(
            event.currentTarget.getBoundingClientRect(),
            event.clientY
          ),
        });
      }}
      onDragStart={() => {
        onDragStateChange({
          draggedHabitId: habit.id,
          overHabitId: habit.id,
          position: "before",
        });
      }}
      onDrop={async (event) => {
        event.preventDefault();
        const draggedHabitId = Number.parseInt(
          event.dataTransfer.getData(HABIT_DRAG_DATA_TYPE),
          10
        );
        const resolvedDraggedHabitId = Number.isNaN(draggedHabitId)
          ? null
          : draggedHabitId;
        const draggedHabit = sectionHabits.find(
          (candidate) => candidate.id === resolvedDraggedHabitId
        );

        if (!draggedHabit || draggedHabit.frequency !== habit.frequency) {
          onDragStateChange(null);
          return;
        }

        await onDrop(
          resolvedDraggedHabitId,
          habit.id,
          getHabitDropPosition(
            event.currentTarget.getBoundingClientRect(),
            event.clientY
          )
        );
      }}
      onExpandedChange={(open) => {
        onExpandedHabitChange(open ? habit.id : null);
      }}
      onRenameHabit={onRenameHabit}
      onReorderHabits={onReorderHabits}
      onPauseHabit={(habitId) => onPauseHabit(habitId, habit.name)}
      onResumeHabit={(habitId) => onResumeHabit(habitId, habit.name)}
      onUpdateHabitCategory={(habitId, category) =>
        onUpdateHabitCategory(habitId, category, habit.name)
      }
      onUpdateHabitFrequency={(habitId, frequency) =>
        onUpdateHabitFrequency(
          habitId,
          frequency,
          habit.targetCount ?? 1,
          habit.name
        )
      }
      onUpdateHabitTargetCount={(habitId, targetCount) =>
        onUpdateHabitTargetCount(habitId, targetCount, habit.name)
      }
      onUpdateHabitWeekdays={(habitId, selectedWeekdays) =>
        onUpdateHabitWeekdays(habitId, selectedWeekdays, habit.name)
      }
    />
  );
}

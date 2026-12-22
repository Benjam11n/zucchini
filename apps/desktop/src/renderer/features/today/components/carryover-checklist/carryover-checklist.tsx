import { CalendarPlus } from "lucide-react";

import { HabitCategorySections } from "@/renderer/features/today/components/habit-category-sections/habit-category-sections";
import { getCarryoverRowId } from "@/renderer/features/today/lib/today-keyboard-row-ids";
import { HabitListCard } from "@/renderer/shared/components/ui/habit-list";
import { HabitListItem } from "@/renderer/shared/components/ui/habit-list-item";
import type { KeyboardRowProps } from "@/renderer/shared/components/ui/habit-list-item";
import type { HabitCarryover } from "@/shared/domain/habit-carryover";

interface CarryoverChecklistProps {
  carryovers: HabitCarryover[];
  getRowProps: (rowId: string) => KeyboardRowProps | undefined;
  onToggle: (carryover: HabitCarryover) => void;
}

export function CarryoverChecklist({
  carryovers,
  getRowProps,
  onToggle,
}: CarryoverChecklistProps) {
  return (
    <HabitListCard
      completedCount={carryovers.filter(({ completed }) => completed).length}
      description="Due today from yesterday."
      icon={CalendarPlus}
      title="Carried over"
      totalCount={carryovers.length}
    >
      <HabitCategorySections
        habits={carryovers}
        renderHabit={(carryover) => {
          const rowId = getCarryoverRowId(carryover);
          return (
            <HabitListItem
              habit={carryover}
              inputId={rowId}
              key={rowId}
              keyboardRowProps={getRowProps(rowId)}
              onToggle={() => onToggle(carryover)}
            />
          );
        }}
      />
    </HabitListCard>
  );
}

import { MoonStar } from "lucide-react";

import { WindDownActionForm } from "@/renderer/features/wind-down/components/wind-down-action-form/wind-down-action-form";
import { WindDownActionRows } from "@/renderer/features/wind-down/components/wind-down-action-rows/wind-down-action-rows";
import { HabitListCard } from "@/renderer/shared/components/ui/habit-list";
import type { RunTodayCommand } from "@/shared/contracts/ipc/app-command-registry";
import type { WindDownState } from "@/shared/domain/wind-down";

interface WindDownPageProps {
  onCommand: RunTodayCommand;
  windDown: WindDownState;
}

export function WindDownPage({ onCommand, windDown }: WindDownPageProps) {
  return (
    <HabitListCard
      completedCount={windDown.completedCount}
      icon={MoonStar}
      title="Wind Down"
      totalCount={windDown.totalCount}
    >
      <WindDownActionForm onCommand={onCommand} />
      <WindDownActionRows actions={windDown.actions} onCommand={onCommand} />
    </HabitListCard>
  );
}

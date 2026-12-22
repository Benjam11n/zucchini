import { Timer } from "lucide-react";

import { GoalProgress } from "@/renderer/features/today/components/goal-progress/goal-progress";
import { cn } from "@/renderer/shared/lib/class-names";
import type { FocusQuotaGoalWithStatus } from "@/shared/domain/goal";

export function FocusQuotaRow({ goal }: { goal: FocusQuotaGoalWithStatus }) {
  return (
    <div
      className={cn(
        "flex items-center gap-2 px-2.5 py-1.5 text-sm font-medium",
        goal.completed ? "text-muted-foreground/65" : "text-primary"
      )}
    >
      <Timer className="size-3.5 shrink-0" />
      Focus quota
      <GoalProgress
        completed={goal.completedMinutes}
        target={goal.targetMinutes}
        unit=" m"
      />
    </div>
  );
}

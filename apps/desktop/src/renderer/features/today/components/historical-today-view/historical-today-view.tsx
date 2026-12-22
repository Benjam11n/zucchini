import { ArrowRight } from "lucide-react";

import { HabitChecklist } from "@/renderer/features/today/components/habit-checklist/habit-checklist";
import { PeriodicHabitChecklist } from "@/renderer/features/today/components/periodic-habit-checklist/periodic-habit-checklist";
import { HistoryStatusBadge } from "@/renderer/shared/components/app/history-status/history-status-badge/history-status-badge";
import { Button } from "@/renderer/shared/components/ui/button";
import { getActivityStatus } from "@/renderer/shared/history/history-summary";
import { formatDateKey } from "@/shared/domain/date-format";
import { isDailyHabit } from "@/shared/domain/habit";
import type { HistoryDay } from "@/shared/domain/history";

interface HistoricalTodayViewProps {
  day: HistoryDay;
  onReturnToToday: () => void;
}

export function HistoricalTodayView({
  day,
  onReturnToToday,
}: HistoricalTodayViewProps) {
  return (
    <div className="grid gap-4">
      <div className="flex items-center justify-between gap-3">
        <HistoryStatusBadge status={getActivityStatus(day.summary)} />
        <Button
          onClick={onReturnToToday}
          size="sm"
          type="button"
          variant="ghost"
        >
          Today
          <ArrowRight className="size-4" />
        </Button>
      </div>
      <HabitChecklist
        emptyMessage="No daily habits were tracked on this day."
        habits={day.habits.filter(isDailyHabit)}
        title={formatDateKey(day.date, "shortDateWithDayShort")}
      />
      <PeriodicHabitChecklist
        dateKey={day.date}
        focusQuotaGoals={day.focusQuotaGoals}
        habits={day.habits.filter((habit) => !isDailyHabit(habit))}
      />
    </div>
  );
}

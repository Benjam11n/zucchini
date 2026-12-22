import {
  formatFocusMinutes,
  getDailyCompletionPercent,
} from "@/renderer/features/history/lib/history-timeline";
import { HistoryStatusBadge } from "@/renderer/shared/components/app/history-status/history-status-badge/history-status-badge";
import { getHistoryDailyCounts } from "@/renderer/shared/history/history-daily-counts";
import { getActivityStatus } from "@/renderer/shared/history/history-summary";
import { cn } from "@/renderer/shared/lib/class-names";
import { formatDateKey } from "@/shared/domain/date-format";
import type { HistorySummaryDay } from "@/shared/domain/history";

interface TimelineDayRowProps {
  day: HistorySummaryDay;
  isSelected: boolean;
  isToday: boolean;
  onSelect: () => void;
}

export function TimelineDayRow({
  day,
  isSelected,
  isToday,
  onSelect,
}: TimelineDayRowProps) {
  const percent = getDailyCompletionPercent(day);
  const status = getActivityStatus(day.summary, isToday);
  const { completed, total } = getHistoryDailyCounts(day);

  return (
    <button
      className={cn(
        "grid w-full grid-cols-[72px_1fr_72px_88px_72px_24px] items-center gap-3 border-b border-l-2 border-b-border/55 border-l-transparent px-3 py-2.5 text-left text-sm transition-colors hover:bg-muted/35 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/40 focus-visible:ring-inset",
        isSelected && "border-l-primary bg-primary/5"
      )}
      onClick={onSelect}
      type="button"
    >
      <div className="font-medium text-foreground">
        {isToday ? "Today" : formatDateKey(day.date, "shortWeekday")}
      </div>
      <div className="min-w-0">
        <p className="truncate text-muted-foreground">
          {formatDateKey(day.date, "shortDate")}
        </p>
      </div>
      <div className="font-medium text-foreground">{percent}%</div>
      <div className="text-muted-foreground">
        {formatFocusMinutes(day.focusMinutes)}
      </div>
      <HistoryStatusBadge
        className="justify-self-start"
        isToday={isToday}
        status={status}
      />
      <div className="flex justify-end">
        <span className="min-w-5 rounded-md bg-muted px-1.5 py-0.5 text-center text-xs font-medium text-muted-foreground">
          {total - completed}
        </span>
      </div>
    </button>
  );
}

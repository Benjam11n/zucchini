import { TimelineDayRow } from "@/renderer/features/history/components/timeline-day-row/timeline-day-row";
import { formatDateKey } from "@/shared/domain/date-format";
import type { HistorySummaryDay } from "@/shared/domain/history";

interface HistoryTimelineContentProps {
  days: HistorySummaryDay[];
  month: string;
  selectedDate: string | undefined;
  todayDate: string;
  onSelectDate: (date: string) => void;
}

export function HistoryTimelineContent({
  days,
  month,
  onSelectDate,
  selectedDate,
  todayDate,
}: HistoryTimelineContentProps) {
  return (
    <section className="grid gap-5">
      <div className="flex items-baseline gap-3">
        <h2 className="text-lg font-semibold tracking-tight text-foreground">
          {formatDateKey(`${month}-01`, "monthYear")}
        </h2>
        <span className="text-sm text-muted-foreground">
          {days.length} tracked days
        </span>
      </div>

      {days.length > 0 ? (
        <div className="overflow-hidden rounded-xl border border-border/70 bg-card/55 px-2">
          <div className="grid grid-cols-[72px_1fr_72px_88px_72px_24px] items-center gap-3 border-b border-border/60 bg-muted/25 px-3 py-2 text-xs font-medium text-muted-foreground">
            <span>Day</span>
            <span>Date</span>
            <span>Complete</span>
            <span>Focus</span>
            <span>Status</span>
            <span className="text-right">Misses</span>
          </div>
          {days.map((day) => (
            <TimelineDayRow
              day={day}
              isSelected={selectedDate === day.date}
              isToday={day.date === todayDate}
              key={day.date}
              onSelect={() => onSelectDate(day.date)}
            />
          ))}
        </div>
      ) : (
        <div className="rounded-md border border-dashed border-border/60 bg-card/45 px-4 py-8 text-center text-sm text-muted-foreground">
          No history for this month.
        </div>
      )}
    </section>
  );
}

import { useEffect, useRef } from "react";

import { HabitActivityRingGlyph } from "@/renderer/shared/components/app/activity-ring/habit-activity-ring-glyph/habit-activity-ring-glyph";
import { HistoryStatusBadge } from "@/renderer/shared/components/app/history-status/history-status-badge/history-status-badge";
import { getActivityStatus } from "@/renderer/shared/history/history-summary";
import { cn } from "@/renderer/shared/lib/class-names";
import { formatDateKey } from "@/shared/domain/date-format";
import type { HistorySummaryDay } from "@/shared/domain/history";

const MAX_HISTORY_DAYS = 14;

interface TodayHistoryCarouselProps {
  /** Newest day first. */
  history: HistorySummaryDay[];
  onSelectDate: (date: string) => void;
  selectedDate: string | null;
}

export function TodayHistoryCarousel({
  history,
  onSelectDate,
  selectedDate,
}: TodayHistoryCarouselProps) {
  const scrollerRef = useRef<HTMLDivElement>(null);
  const days = history.slice(0, MAX_HISTORY_DAYS).toReversed();

  // Start at the newest day, which is on the right.
  useEffect(() => {
    const scroller = scrollerRef.current;
    if (scroller) {
      scroller.scrollLeft = scroller.scrollWidth;
    }
  }, [days.length]);

  if (days.length === 0) {
    return null;
  }

  return (
    <div
      className="flex h-28 items-center gap-2 overflow-x-auto overscroll-x-contain rounded-md bg-card px-2 [scrollbar-width:none] ring-1 ring-foreground/10 sm:gap-4"
      ref={scrollerRef}
    >
      {days.map((day) => {
        const isSelected = day.date === selectedDate;

        return (
          <button
            aria-pressed={isSelected}
            className={cn(
              "flex shrink-0 cursor-pointer flex-col items-center gap-1 rounded-md px-2 py-1 transition-opacity outline-none hover:opacity-100 focus-visible:ring-3 focus-visible:ring-ring/50",
              isSelected
                ? "text-foreground"
                : "text-muted-foreground opacity-80"
            )}
            key={day.date}
            onClick={() => onSelectDate(day.date)}
            type="button"
          >
            <HabitActivityRingGlyph
              categoryProgress={day.categoryProgress}
              size={48}
            />
            <span className="text-[0.65rem] font-semibold tracking-widest uppercase">
              {formatDateKey(day.date, "shortWeekday")}
            </span>
            <HistoryStatusBadge
              className={cn(isSelected && "border-primary/45")}
              compact
              status={getActivityStatus(day.summary)}
            />
          </button>
        );
      })}
    </div>
  );
}

import {
  CalendarPlus,
  HeartPulse,
  MoreHorizontal,
  Pause,
  X,
} from "lucide-react";

import {
  getMonthToDateCompletions,
  getWeekCompletions,
} from "@/renderer/features/today/lib/today-sidebar-metrics";
import type { DayCompletion } from "@/renderer/features/today/lib/today-sidebar-metrics";
import { HabitActivityRingGlyph } from "@/renderer/shared/components/app/activity-ring/habit-activity-ring-glyph/habit-activity-ring-glyph";
import { HISTORY_STATUS_UI } from "@/renderer/shared/components/app/history-status/lib/history-status-ui";
import { Button } from "@/renderer/shared/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/renderer/shared/components/ui/dropdown-menu";
import { Separator } from "@/renderer/shared/components/ui/separator";
import { cn } from "@/renderer/shared/lib/class-names";
import type { RunTodayCommand } from "@/shared/contracts/ipc/app-command-registry";
import { formatDateKey } from "@/shared/domain/date-format";
import type { DayStatusKind } from "@/shared/domain/day-status";
import { getHabitCategoryProgress, isDailyHabit } from "@/shared/domain/habit";
import type { HistorySummaryDay } from "@/shared/domain/history";
import type { TodayState } from "@/shared/read-models/today-state";

const DAY_STATUSES = {
  rescheduled: {
    icon: CalendarPlus,
    message: "Unfinished habits carried over.",
  },
  rest: { icon: Pause, message: "Habits paused." },
  sick: { icon: HeartPulse, message: "Streak preserved." },
};

const isComplete = ({ completed, total }: DayCompletion) =>
  total > 0 && completed === total;

const formatDays = (days: number) => `${days} ${days === 1 ? "day" : "days"}`;

function DayStatusBanner({
  kind,
  onClear,
}: {
  kind: DayStatusKind | null;
  onClear: () => void;
}) {
  if (!kind) {
    return null;
  }

  const { icon: Icon, message } = DAY_STATUSES[kind];
  const { badgeClassName, label } = HISTORY_STATUS_UI[kind];

  return (
    <div
      className={cn(
        "flex items-center gap-2.5 rounded-lg px-3 py-2 text-xs animate-in fade-in-0",
        badgeClassName
      )}
    >
      <Icon className="size-4 shrink-0" />
      <div className="min-w-0 flex-1">
        <p className="font-semibold">{label}</p>
        <p className="opacity-80">{message}</p>
      </div>
      <Button
        aria-label="Clear day status"
        onClick={onClear}
        size="icon-xs"
        type="button"
        variant="ghost"
      >
        <X className="size-3.5" />
      </Button>
    </div>
  );
}

function WeekBars({ days }: { days: DayCompletion[] }) {
  return (
    <div className="flex h-28 gap-2">
      {days.map((day) => {
        const { completed, date, total } = day;
        const percent = total === 0 ? 0 : (completed / total) * 100;
        const label =
          total === 0
            ? `${date}: no daily habits tracked`
            : `${date}: ${completed} of ${total} daily habits complete`;

        return (
          <div
            aria-label={label}
            className="flex flex-1 flex-col items-center gap-2"
            key={date}
            role="img"
            title={label}
          >
            <div className="flex w-full flex-1 items-end">
              <div
                className={cn(
                  "w-full rounded-t-sm",
                  percent === 0 && "bg-muted",
                  percent > 0 && "bg-primary/60",
                  percent === 100 && "bg-primary"
                )}
                style={{
                  height: `${Math.max(total === 0 ? 4 : 10, percent)}%`,
                }}
              />
            </div>
            <span className="text-[11px] font-medium text-muted-foreground">
              {formatDateKey(date, "shortWeekday").charAt(0)}
            </span>
          </div>
        );
      })}
    </div>
  );
}

interface TodaySidebarProps {
  history: HistorySummaryDay[];
  onCommand: RunTodayCommand;
  state: TodayState;
}

export function TodaySidebar({ history, onCommand, state }: TodaySidebarProps) {
  const { date, dayStatus, streak } = state;
  const dailyHabits = state.habits.filter(isDailyHabit);
  const categoryProgress = getHabitCategoryProgress(dailyHabits);
  const days = [
    ...history.filter((day) => day.date !== date),
    { categoryProgress, date },
  ];
  const monthDays = getMonthToDateCompletions(days, date);
  const completeDayCount = monthDays.filter(isComplete).length;

  const setDayStatus = (kind: DayStatusKind | null) =>
    void onCommand({ payload: { kind }, type: "today.setDayStatus" });

  return (
    <div className="grid min-w-0 gap-6">
      <section className="grid gap-4">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-semibold tracking-tight">Today</h2>
            <p className="text-xs text-muted-foreground">
              {dailyHabits.filter(({ completed }) => completed).length} of{" "}
              {dailyHabits.length} complete
            </p>
          </div>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                aria-label="Open today options"
                size="icon-xs"
                type="button"
                variant="ghost"
              >
                <MoreHorizontal className="size-3.5" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-64">
              <DropdownMenuItem onClick={() => setDayStatus("sick")}>
                <HeartPulse className="size-4 text-amber-600" />
                Sick day
                <span className="ml-auto text-xs text-muted-foreground">
                  Preserve streak
                </span>
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => setDayStatus("rest")}>
                <Pause className="size-4 text-sky-600" />
                Rest day
                <span className="ml-auto text-xs text-muted-foreground">
                  Pause habits
                </span>
              </DropdownMenuItem>
              {dayStatus ? (
                <DropdownMenuItem onClick={() => setDayStatus(null)}>
                  <X className="size-4" />
                  Clear day status
                </DropdownMenuItem>
              ) : null}
            </DropdownMenuContent>
          </DropdownMenu>
        </div>

        <DayStatusBanner
          key={dayStatus}
          kind={dayStatus}
          onClear={() => setDayStatus(null)}
        />

        <div className="flex justify-center py-1">
          <HabitActivityRingGlyph
            categoryProgress={categoryProgress}
            size={144}
          />
        </div>
      </section>

      <Separator />

      <section className="grid gap-2">
        <h2 className="text-sm font-medium text-muted-foreground">
          Current streak
        </h2>
        <p className="flex items-baseline gap-2">
          <span className="text-5xl font-semibold tracking-tight">
            {streak.currentStreak}
          </span>
          <span className="text-muted-foreground">
            {streak.currentStreak === 1 ? "day" : "days"}
          </span>
        </p>
        <p className="text-sm text-muted-foreground">
          Best: {formatDays(streak.bestStreak)}
        </p>
      </section>

      <Separator />

      <section className="grid gap-2">
        <h2 className="text-sm font-medium text-muted-foreground">
          Consistency
        </h2>
        <p className="text-5xl font-semibold tracking-tight">
          {Math.round((completeDayCount / monthDays.length) * 100)}%
        </p>
        <div className="flex items-center justify-between gap-3">
          <p className="text-sm text-muted-foreground">
            {completeDayCount} of {monthDays.length} days
          </p>
          <div aria-hidden="true" className="grid grid-cols-10 gap-1">
            {monthDays.map((day) => (
              <span
                className={cn(
                  "size-1.5 rounded-full",
                  isComplete(day) ? "bg-primary" : "bg-muted"
                )}
                key={day.date}
              />
            ))}
          </div>
        </div>
        <div className="mt-5 grid gap-2">
          <WeekBars days={getWeekCompletions(days, date)} />
          <p className="text-xs text-muted-foreground">This week</p>
        </div>
      </section>
    </div>
  );
}

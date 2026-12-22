import { Plus, Settings2 } from "lucide-react";
import { useState } from "react";

import { CarryoverChecklist } from "@/renderer/features/today/components/carryover-checklist/carryover-checklist";
import { HabitChecklist } from "@/renderer/features/today/components/habit-checklist/habit-checklist";
import { HistoricalTodayView } from "@/renderer/features/today/components/historical-today-view/historical-today-view";
import { PeriodicHabitChecklist } from "@/renderer/features/today/components/periodic-habit-checklist/periodic-habit-checklist";
import { TodayCelebrationOverlay } from "@/renderer/features/today/components/today-celebration-overlay/today-celebration-overlay";
import { TodayHabitManagerDialog } from "@/renderer/features/today/components/today-habit-manager-dialog/today-habit-manager-dialog";
import { TodayHistoryCarousel } from "@/renderer/features/today/components/today-history-carousel/today-history-carousel";
import { TodayKeyboardHint } from "@/renderer/features/today/components/today-keyboard-hint/today-keyboard-hint";
import { useTodayFeedback } from "@/renderer/features/today/hooks/use-today-feedback";
import { useTodayKeyboard } from "@/renderer/features/today/hooks/use-today-keyboard";
import type { TodayKeyboardRow } from "@/renderer/features/today/hooks/use-today-keyboard";
import {
  getCarryoverRowId,
  getHabitRowId,
} from "@/renderer/features/today/lib/today-keyboard-row-ids";
import { Button } from "@/renderer/shared/components/ui/button";
import type { RunTodayCommand } from "@/shared/contracts/ipc/app-command-registry";
import {
  HABIT_CATEGORY_SLOTS,
  isDailyHabit,
  isHabitPaused,
} from "@/shared/domain/habit";
import type { Habit, HabitWithStatus } from "@/shared/domain/habit";
import type { HabitCarryover } from "@/shared/domain/habit-carryover";
import type { HistoryDay, HistorySummaryDay } from "@/shared/domain/history";
import type { TodayState } from "@/shared/read-models/today-state";

interface TodayPageProps {
  /** Newest day first. Null until it is loaded. */
  history: HistorySummaryDay[] | null;
  historyDays: Record<string, HistoryDay>;
  managedHabits: Habit[];
  onCommand: RunTodayCommand;
  onLoadHistoryDay: (date: string) => void;
  state: TodayState;
}

const sortByCategory = <T extends Habit>(habits: T[]): T[] =>
  HABIT_CATEGORY_SLOTS.flatMap(({ value }) =>
    habits.filter(({ category }) => category === value)
  );

function CurrentToday({
  managedHabits,
  onCommand,
  state,
}: Pick<TodayPageProps, "managedHabits" | "onCommand" | "state">) {
  const { dayStatus, habitCarryovers } = state;
  const dailyHabits = state.habits.filter(isDailyHabit);
  const periodicHabits = state.habits.filter((habit) => !isDailyHabit(habit));

  const toggleHabit = (habitId: number) =>
    void onCommand({ payload: { habitId }, type: "habit.toggle" });
  const toggleCarryover = ({ id: habitId, sourceDate }: HabitCarryover) =>
    void onCommand({
      payload: { habitId, sourceDate },
      type: "today.toggleCarryover",
    });
  const changeProgress = (habitId: number, change: -1 | 1) =>
    void onCommand({
      payload: { habitId },
      type:
        change === 1 ? "habit.incrementProgress" : "habit.decrementProgress",
    });

  const createPeriodicRow = (habit: HabitWithStatus): TodayKeyboardRow => ({
    id: getHabitRowId(habit),
    isComplete: habit.completed,
    kind: "periodic",
    onActivate: () => changeProgress(habit.id, 1),
    ...(habit.completedCount > 0
      ? { onDecrement: () => changeProgress(habit.id, -1) }
      : {}),
  });
  const { getRowProps, hintKind } = useTodayKeyboard([
    ...(dayStatus ? [] : sortByCategory(dailyHabits)).map(
      (habit): TodayKeyboardRow => ({
        id: getHabitRowId(habit),
        isComplete: habit.completed,
        kind: "checklist",
        onActivate: () => toggleHabit(habit.id),
      })
    ),
    ...sortByCategory(habitCarryovers).map((carryover): TodayKeyboardRow => ({
      id: getCarryoverRowId(carryover),
      isComplete: carryover.completed,
      kind: "checklist",
      onActivate: () => toggleCarryover(carryover),
    })),
    ...periodicHabits
      .filter(({ frequency }) => frequency === "weekly")
      .map(createPeriodicRow),
    ...periodicHabits
      .filter(({ frequency }) => frequency === "monthly")
      .map(createPeriodicRow),
  ]);

  const renderHabitManager = (trigger: React.ReactNode) => (
    <TodayHabitManagerDialog
      habits={managedHabits}
      onCommand={onCommand}
      trigger={trigger}
    />
  );

  return (
    <>
      <TodayKeyboardHint kind={hintKind} />

      <HabitChecklist
        categoryStreaks={state.categoryStreaks}
        disabled={dayStatus !== null}
        emptyAction={renderHabitManager(
          <Button size="sm" type="button" variant="outline">
            <Plus className="size-4" />
            Create your first habit
          </Button>
        )}
        emptyMessage="No daily habits yet. Create one to start building momentum."
        getRowProps={getRowProps}
        habitStreaks={state.habitStreaks}
        habits={dailyHabits}
        headerActions={renderHabitManager(
          <Button size="sm" type="button" variant="outline">
            <Settings2 className="size-4" />
            Manage
          </Button>
        )}
        onResume={(habitId) =>
          void onCommand({ payload: { habitId }, type: "habit.resume" })
        }
        onToggle={toggleHabit}
        pausedHabits={managedHabits.filter(isHabitPaused)}
        title="Today"
      />

      {habitCarryovers.length > 0 ? (
        <CarryoverChecklist
          carryovers={habitCarryovers}
          getRowProps={getRowProps}
          onToggle={toggleCarryover}
        />
      ) : null}

      <PeriodicHabitChecklist
        dateKey={state.date}
        focusQuotaGoals={state.focusQuotaGoals}
        getRowProps={getRowProps}
        habits={periodicHabits}
        onChangeProgress={changeProgress}
      />
    </>
  );
}

export function TodayPage({
  history,
  historyDays,
  managedHabits,
  onCommand,
  onLoadHistoryDay,
  state,
}: TodayPageProps) {
  const [selectedDate, setSelectedDate] = useState<string | null>(null);
  const selectedDay = selectedDate ? historyDays[selectedDate] : undefined;

  // The streak needs the daily habits and everything that was carried over.
  const requiredHabits = [
    ...state.habits.filter(isDailyHabit),
    ...state.habitCarryovers,
  ];
  const isCelebrating = useTodayFeedback(
    state,
    requiredHabits.filter(({ completed }) => completed).length,
    requiredHabits.length
  );

  return (
    <div
      className="grid w-full min-w-0 gap-6"
      data-screenshot-ready={history ? "true" : undefined}
    >
      <TodayCelebrationOverlay isOpen={isCelebrating} />
      <TodayHistoryCarousel
        history={(history ?? []).filter(({ date }) => date < state.date)}
        onSelectDate={(date) => {
          setSelectedDate(date);
          onLoadHistoryDay(date);
        }}
        selectedDate={selectedDate}
      />

      {selectedDate ? null : (
        <CurrentToday
          managedHabits={managedHabits}
          onCommand={onCommand}
          state={state}
        />
      )}
      {selectedDate && !selectedDay ? (
        <p className="text-sm text-muted-foreground">Loading history…</p>
      ) : null}
      {selectedDay ? (
        <HistoricalTodayView
          day={selectedDay}
          onReturnToToday={() => setSelectedDate(null)}
        />
      ) : null}
    </div>
  );
}

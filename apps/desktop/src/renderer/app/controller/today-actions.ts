import { toast } from "sonner";

import { useTodayStore } from "@/renderer/features/today/state/today-store";
import { getErrorMessage } from "@/renderer/shared/lib/error-message";
import type {
  HabitStatusCommand,
  TodayCommand,
} from "@/shared/contracts/ipc/app-command-registry";
import type { Habit, HabitWithStatus } from "@/shared/domain/habit";
import type { HabitStatusPatch } from "@/shared/read-models/habit-status-patch";
import type { TodayState } from "@/shared/read-models/today-state";

const latestStatusCommands = new Map<number, HabitStatusCommand>();

async function applyTodayState(todayState: TodayState): Promise<void> {
  const managedHabits = await window.desktop.query({ type: "habit.list" });
  useTodayStore.setState({ managedHabits, todayState });
}

export async function reloadToday(): Promise<void> {
  await applyTodayState(await window.desktop.query({ type: "today.get" }));
}

function getNextCompletedCount(
  { completed, completedCount, targetCount }: HabitWithStatus,
  type: HabitStatusCommand["type"]
): number {
  switch (type) {
    case "habit.decrementProgress": {
      return Math.max(0, completedCount - 1);
    }
    case "habit.incrementProgress": {
      return completedCount + 1;
    }
    default: {
      return completed ? 0 : targetCount;
    }
  }
}

function applyHabitStatusPatch({
  habit: nextHabit,
  ...patch
}: HabitStatusPatch & Partial<Pick<TodayState, "habitStreaks">>): void {
  useTodayStore.setState(({ todayState }) => ({
    todayState: todayState && {
      ...todayState,
      ...patch,
      habits: todayState.habits.map((habit) =>
        habit.id === nextHabit.id ? nextHabit : habit
      ),
    },
  }));
}

function applyOptimisticHabitStatus({
  payload: { habitId },
  type,
}: HabitStatusCommand): void {
  const { todayState } = useTodayStore.getState();
  const habit = todayState?.habits.find(({ id }) => id === habitId);
  if (!(todayState && habit)) {
    return;
  }

  const completedCount = getNextCompletedCount(habit, type);
  const completed = completedCount >= habit.targetCount;
  const { habitStreaks } = todayState;
  const streak = habitStreaks[habitId] ?? { bestStreak: 0, currentStreak: 0 };
  const currentStreak = Math.max(
    0,
    streak.currentStreak + (completed ? 1 : -1)
  );

  applyHabitStatusPatch({
    habit: { ...habit, completed, completedCount },
    ...(habit.frequency === "daily" && completed !== habit.completed
      ? {
          habitStreaks: {
            ...habitStreaks,
            [habitId]: {
              bestStreak: Math.max(streak.bestStreak, currentStreak),
              currentStreak,
            },
          },
        }
      : {}),
  });
}

async function runHabitStatusCommand(
  command: HabitStatusCommand
): Promise<void> {
  const { habitId } = command.payload;
  latestStatusCommands.set(habitId, command);
  applyOptimisticHabitStatus(command);

  const patch = await window.desktop.command(command);

  // A newer click on the same habit already shows a later status.
  if (latestStatusCommands.get(habitId) === command) {
    applyHabitStatusPatch(patch);
  }
}

function applyHabitOrder(habitIds: number[]): void {
  const reorder = <T extends Habit>(habits: T[]): T[] =>
    habits
      .map((habit) => ({ ...habit, sortOrder: habitIds.indexOf(habit.id) }))
      .toSorted((left, right) => left.sortOrder - right.sortOrder);

  useTodayStore.setState(({ managedHabits, todayState }) => ({
    managedHabits: reorder(managedHabits),
    todayState: todayState && {
      ...todayState,
      habits: reorder(todayState.habits),
    },
  }));
}

function isHabitStatusCommand(
  command: TodayCommand
): command is HabitStatusCommand {
  return (
    command.type === "habit.decrementProgress" ||
    command.type === "habit.incrementProgress" ||
    command.type === "habit.toggle"
  );
}

export async function runTodayCommand(command: TodayCommand): Promise<boolean> {
  try {
    if (isHabitStatusCommand(command)) {
      await runHabitStatusCommand(command);
      return true;
    }

    if (command.type === "habit.reorder") {
      applyHabitOrder(command.payload.habitIds);
    }
    await applyTodayState(await window.desktop.command(command));
    return true;
  } catch (error) {
    toast.error(getErrorMessage(error));
    // Drop whatever was shown optimistically.
    await reloadToday();
    return false;
  }
}

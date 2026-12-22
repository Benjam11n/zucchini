import { create } from "zustand";

import type { Habit } from "@/shared/domain/habit";
import type { TodayState } from "@/shared/read-models/today-state";

interface TodayStoreState {
  managedHabits: Habit[];
  todayState: TodayState | null;
}

export const useTodayStore = create<TodayStoreState>()(() => ({
  managedHabits: [],
  todayState: null,
}));

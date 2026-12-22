import type { HabitWithStatus } from "@/shared/domain/habit";
import type { TodayState } from "@/shared/read-models/today-state";

/** What changes on the Today page when a habit's progress changes. */
export interface HabitStatusPatch extends Pick<
  TodayState,
  "categoryStreaks" | "streak"
> {
  habit: HabitWithStatus;
}

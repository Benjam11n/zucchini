import type { HabitCategory, HabitFrequency } from "./habit";

type WeeklyReviewDayStatus =
  | "complete"
  | "empty"
  | "freeze"
  | "missed"
  | "rescheduled"
  | "rest"
  | "sick";

export interface WeeklyReviewDayPoint {
  completedHabitCount: number;
  completionRate: number | null;
  date: string;
  label: string;
  shortLabel: string;
  status: WeeklyReviewDayStatus;
}

export interface WeeklyReviewHabitMetric {
  category: HabitCategory;
  completedOpportunities: number;
  completionRate: number;
  frequency: HabitFrequency;
  habitId: number;
  missedOpportunities: number;
  name: string;
  opportunities: number;
  sortOrder: number;
}

export type WeeklyReviewHabitHeatmapCellStatus =
  | "complete"
  | "missed"
  | "not-scheduled"
  | "partial";

export interface WeeklyReviewHabitHeatmapCell {
  date: string;
  status: WeeklyReviewHabitHeatmapCellStatus;
  weekdayLabel: string;
}

export interface WeeklyReviewHabitHeatmapRow extends WeeklyReviewHabitMetric {
  cells: WeeklyReviewHabitHeatmapCell[];
}

export interface WeeklyReviewListItem {
  completionRate: number;
  label: string;
  weekEnd: string;
  weekStart: string;
}

export interface WeeklyReview {
  completedDays: number;
  completionRate: number;
  dailyCadence: WeeklyReviewDayPoint[];
  endingStreak: number | null;
  freezeDays: number;
  focusMinutes: number;
  habitHeatmapRows: WeeklyReviewHabitHeatmapRow[];
  habitMetrics: WeeklyReviewHabitMetric[];
  label: string;
  mostMissedHabits: WeeklyReviewHabitMetric[];
  restDays: number;
  sickDays: number;
  trackedDays: number;
  weekEnd: string;
  weekStart: string;
}

export type WeeklyReviewTrendPoint = Pick<
  WeeklyReview,
  "completionRate" | "focusMinutes" | "label" | "weekStart"
>;

export interface WeeklyReviewOverview {
  availableWeeks: WeeklyReviewListItem[];
  latestReview: WeeklyReview | null;
  trend: WeeklyReviewTrendPoint[];
}

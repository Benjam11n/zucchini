export type GoalFrequency = "monthly" | "weekly";

export const FOCUS_QUOTA_MINUTES_RANGE = {
  monthly: { max: 44_640, min: 30 },
  weekly: { max: 10_080, min: 30 },
} as const satisfies Record<GoalFrequency, { max: number; min: number }>;

export interface FocusQuotaGoal {
  archivedAt: string | null;
  createdAt: string;
  frequency: GoalFrequency;
  id: number;
  isArchived: boolean;
  targetMinutes: number;
}

export interface FocusQuotaGoalWithStatus extends FocusQuotaGoal {
  completed: boolean;
  completedMinutes: number;
  kind: "focus-quota";
  periodEnd: string;
  periodStart: string;
}

export function normalizeGoalFrequency(value: string): GoalFrequency {
  return value === "monthly" ? "monthly" : "weekly";
}

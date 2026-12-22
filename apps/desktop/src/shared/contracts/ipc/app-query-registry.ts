import { z } from "zod";
import type { ZodType } from "zod";

import type { FocusSession } from "@/shared/domain/focus-session";
import type { PersistedFocusTimerState } from "@/shared/domain/focus-timer";
import type { Habit } from "@/shared/domain/habit";
import type { HistoryDay, HistorySummaryDay } from "@/shared/domain/history";
import type { InsightsDashboard } from "@/shared/domain/insights";
import type {
  WeeklyReview,
  WeeklyReviewOverview,
} from "@/shared/domain/weekly-review";
import type { TodayState } from "@/shared/read-models/today-state";

import {
  focusSessionListPayloadSchema,
  historyDayPayloadSchema,
  historyYearPayloadSchema,
  optionalInsightsPayloadSchema,
  optionalLimitPayloadSchema,
  weeklyReviewPayloadSchema,
} from "./app-schemas";

interface AppQueryResults {
  "focusSession.list": FocusSession[];
  "focusTimer.getState": PersistedFocusTimerState | null;
  "habit.list": Habit[];
  "history.getDay": HistoryDay;
  "history.summary": HistorySummaryDay[];
  "history.summaryYear": HistorySummaryDay[];
  "history.years": number[];
  "insights.dashboard": InsightsDashboard;
  "today.get": TodayState;
  "weeklyReview.get": WeeklyReview;
  "weeklyReview.overview": WeeklyReviewOverview;
}

export const appQuerySchemas = {
  "focusSession.list": focusSessionListPayloadSchema,
  "focusTimer.getState": z.undefined(),
  "habit.list": z.undefined(),
  "history.getDay": historyDayPayloadSchema,
  "history.summary": optionalLimitPayloadSchema,
  "history.summaryYear": historyYearPayloadSchema,
  "history.years": z.undefined(),
  "insights.dashboard": optionalInsightsPayloadSchema,
  "today.get": z.undefined(),
  "weeklyReview.get": weeklyReviewPayloadSchema,
  "weeklyReview.overview": z.undefined(),
} satisfies Record<keyof AppQueryResults, ZodType>;

type AppQueryType = keyof AppQueryResults;
type AppQueryPayload<T extends AppQueryType> = z.infer<
  (typeof appQuerySchemas)[T]
>;

export type AppQuery = {
  [T in AppQueryType]: undefined extends AppQueryPayload<T>
    ? { payload?: AppQueryPayload<T>; type: T }
    : { payload: AppQueryPayload<T>; type: T };
}[AppQueryType];

export type ResultForAppQueryType<T extends AppQueryType> = AppQueryResults[T];

export type ResultForAppQuery<Q extends AppQuery> = ResultForAppQueryType<
  Q["type"]
>;

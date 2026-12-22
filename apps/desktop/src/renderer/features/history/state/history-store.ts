import { create } from "zustand";

import { getErrorMessage } from "@/renderer/shared/lib/error-message";
import { toDateKey } from "@/shared/domain/date-key";
import type { HistoryDay, HistorySummaryDay } from "@/shared/domain/history";

const RECENT_HISTORY_DAYS = 32;

export type HistoryMode = "review" | "timeline";

interface HistoryStoreState {
  dayByDate: Record<string, HistoryDay>;
  error: string | null;
  historyByYear: Record<number, HistorySummaryDay[]>;
  historyYears: number[];
  mode: HistoryMode;
  recentHistory: HistorySummaryDay[] | null;
  /** The day (`YYYY-MM-DD`) or month (`YYYY-MM`) picked in the timeline. */
  selection: string;
}

export const useHistoryStore = create<HistoryStoreState>()(() => ({
  dayByDate: {},
  error: null,
  historyByYear: {},
  historyYears: [],
  mode: "timeline",
  recentHistory: null,
  selection: toDateKey(new Date()),
}));

async function load<T>(
  request: Promise<T>,
  getPatch: (result: T) => Partial<HistoryStoreState>
): Promise<void> {
  try {
    const result = await request;
    useHistoryStore.setState({ error: null, ...getPatch(result) });
  } catch (error) {
    useHistoryStore.setState({ error: getErrorMessage(error) });
  }
}

export function loadHistoryDay(date: string): Promise<void> {
  return load(
    window.desktop.query({ payload: { date }, type: "history.getDay" }),
    (day) => ({
      dayByDate: { ...useHistoryStore.getState().dayByDate, [date]: day },
    })
  );
}

export function loadRecentHistory(): Promise<void> {
  return load(
    window.desktop.query({
      payload: { limit: RECENT_HISTORY_DAYS },
      type: "history.summary",
    }),
    (recentHistory) => ({ recentHistory })
  );
}

export function loadHistoryYears(): Promise<void> {
  return load(
    window.desktop.query({ type: "history.years" }),
    (historyYears) => ({ historyYears })
  );
}

export function loadHistoryYear(year: number): Promise<void> {
  return load(
    window.desktop.query({ payload: { year }, type: "history.summaryYear" }),
    (history) => ({
      historyByYear: {
        ...useHistoryStore.getState().historyByYear,
        [year]: history,
      },
    })
  );
}

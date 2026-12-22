import { create } from "zustand";

import { getErrorMessage } from "@/renderer/shared/lib/error-message";
import { STORAGE_KEYS } from "@/renderer/shared/lib/storage";
import type {
  WeeklyReview,
  WeeklyReviewOverview,
} from "@/shared/domain/weekly-review";

interface WeeklyReviewStoreState {
  error: string | null;
  lastSeenWeekStart: string | null;
  overview: WeeklyReviewOverview | null;
  review: WeeklyReview | null;
}

export const useWeeklyReviewStore = create<WeeklyReviewStoreState>()(() => ({
  error: null,
  lastSeenWeekStart: localStorage.getItem(STORAGE_KEYS.lastSeenWeeklyReview),
  overview: null,
  review: null,
}));

export async function selectWeeklyReview(weekStart: string): Promise<void> {
  try {
    const review = await window.desktop.query({
      payload: { weekStart },
      type: "weeklyReview.get",
    });
    useWeeklyReviewStore.setState({ error: null, review });
  } catch (error) {
    useWeeklyReviewStore.setState({ error: getErrorMessage(error) });
  }
}

export async function loadWeeklyReviewOverview(): Promise<void> {
  try {
    const overview = await window.desktop.query({
      type: "weeklyReview.overview",
    });
    useWeeklyReviewStore.setState({
      error: null,
      overview,
      review: overview.latestReview,
    });
  } catch (error) {
    useWeeklyReviewStore.setState({ error: getErrorMessage(error) });
  }
}

export function markWeeklyReviewSeen(weekStart: string): void {
  localStorage.setItem(STORAGE_KEYS.lastSeenWeeklyReview, weekStart);
  useWeeklyReviewStore.setState({ lastSeenWeekStart: weekStart });
}

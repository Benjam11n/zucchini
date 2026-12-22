import { useEffect } from "react";

import { useAppStore } from "@/renderer/app/state/app-store";
import { loadRecentHistory } from "@/renderer/features/history/state/history-store";
import { loadWeeklyReviewOverview } from "@/renderer/features/weekly-review/state/weekly-review-store";
import { getErrorMessage } from "@/renderer/shared/lib/error-message";
import { toDateKey } from "@/shared/domain/date-key";

import { reloadToday } from "./today-actions";

export async function loadApp(): Promise<void> {
  useAppStore.setState({ bootError: null });

  try {
    await reloadToday();
    await Promise.all([loadRecentHistory(), loadWeeklyReviewOverview()]);
  } catch (error) {
    useAppStore.setState({ bootError: getErrorMessage(error) });
  }
}

function getMillisecondsUntilTomorrow(): number {
  const now = new Date();
  return new Date(now).setHours(24, 0, 0, 0) - now.getTime();
}

export function useAppLifecycle(todayDate: string | undefined): void {
  useEffect(() => {
    void loadApp();

    return window.desktop.onWindDownNavigationRequested(() => {
      useAppStore.setState({ tab: "windDown" });
    });
  }, []);

  useEffect(() => {
    if (!todayDate) {
      return;
    }

    const refreshIfNewDay = () => {
      if (todayDate !== toDateKey(new Date())) {
        void loadApp();
      }
    };

    refreshIfNewDay();
    const midnightTimer = window.setTimeout(
      refreshIfNewDay,
      getMillisecondsUntilTomorrow()
    );
    // The timer does not run while the computer sleeps.
    window.addEventListener("focus", refreshIfNewDay);
    document.addEventListener("visibilitychange", refreshIfNewDay);

    return () => {
      window.clearTimeout(midnightTimer);
      window.removeEventListener("focus", refreshIfNewDay);
      document.removeEventListener("visibilitychange", refreshIfNewDay);
    };
  }, [todayDate]);
}

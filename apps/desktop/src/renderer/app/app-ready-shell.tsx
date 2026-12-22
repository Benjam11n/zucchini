import { lazy, Suspense } from "react";

import { runTodayCommand } from "@/renderer/app/controller/today-actions";
import { useSettingsAutosave } from "@/renderer/app/controller/use-settings-autosave";
import { LoadingStateCard } from "@/renderer/app/loading-state-card";
import { AppShell } from "@/renderer/app/shell/app-shell";
import { useAppStore } from "@/renderer/app/state/app-store";
import type { AppTab } from "@/renderer/app/state/app-store";
import { HistorySidebar } from "@/renderer/features/history/components/history-sidebar/history-sidebar";
import { HistoryPage } from "@/renderer/features/history/history-page";
import {
  loadHistoryDay,
  useHistoryStore,
} from "@/renderer/features/history/state/history-store";
import {
  changeSettings,
  useSettingsStore,
} from "@/renderer/features/settings/state/settings-store";
import { TodaySidebar } from "@/renderer/features/today/components/today-sidebar/today-sidebar";
import { useTodayStore } from "@/renderer/features/today/state/today-store";
import { TodayPage } from "@/renderer/features/today/today-page";
import { WeeklyReviewSpotlightBanner } from "@/renderer/features/weekly-review/components/weekly-review-spotlight-banner/weekly-review-spotlight-banner";
import {
  markWeeklyReviewSeen,
  useWeeklyReviewStore,
} from "@/renderer/features/weekly-review/state/weekly-review-store";
import { WindDownPage } from "@/renderer/features/wind-down/wind-down-page";
import { HabitCategoryPreferencesProvider } from "@/renderer/shared/providers/habit-category-preferences";
import { isMonday } from "@/shared/domain/date-key";
import type { HistorySummaryDay } from "@/shared/domain/history";
import type { AppSettings } from "@/shared/domain/settings";
import type { TodayState } from "@/shared/read-models/today-state";

const FocusPage = lazy(async () => {
  const { FocusPage: Component } =
    await import("@/renderer/features/focus/focus-page");
  return { default: Component };
});
const InsightsPage = lazy(async () => {
  const { InsightsPage: Component } =
    await import("@/renderer/features/insights/insights-page");
  return { default: Component };
});
const SettingsPage = lazy(async () => {
  const { SettingsPage: Component } =
    await import("@/renderer/features/settings/settings-page");
  return { default: Component };
});

const changeTab = (tab: AppTab) => useAppStore.setState({ tab });

function CurrentPage({
  settings,
  tab,
  todayState,
}: {
  settings: AppSettings;
  tab: AppTab;
  todayState: TodayState;
}) {
  const { fieldErrors } = useSettingsStore();
  const { dayByDate, recentHistory } = useHistoryStore();
  const { managedHabits } = useTodayStore();

  switch (tab) {
    case "focus": {
      return (
        <FocusPage
          fieldErrors={fieldErrors}
          onSettingsChange={changeSettings}
          settings={settings}
          todayDate={todayState.date}
        />
      );
    }
    case "history": {
      return <HistoryPage todayDate={todayState.date} />;
    }
    case "insights": {
      return <InsightsPage />;
    }
    case "settings": {
      return (
        <SettingsPage
          focusQuotaGoals={todayState.focusQuotaGoals}
          habits={managedHabits}
          onCommand={runTodayCommand}
          onOpenWindDown={() => changeTab("windDown")}
          settings={settings}
        />
      );
    }
    case "windDown": {
      return (
        <WindDownPage
          onCommand={runTodayCommand}
          windDown={todayState.windDown}
        />
      );
    }
    default: {
      return (
        <TodayPage
          history={recentHistory}
          historyDays={dayByDate}
          managedHabits={managedHabits}
          onCommand={runTodayCommand}
          onLoadHistoryDay={(date) => void loadHistoryDay(date)}
          state={todayState}
        />
      );
    }
  }
}

function getRightSidebar(
  tab: AppTab,
  todayState: TodayState,
  recentHistory: HistorySummaryDay[] | null
) {
  if (tab === "history") {
    return <HistorySidebar todayDate={todayState.date} />;
  }
  if (tab === "today") {
    return (
      <TodaySidebar
        history={recentHistory ?? []}
        onCommand={runTodayCommand}
        state={todayState}
      />
    );
  }
  return null;
}

function WeeklyReviewBanner({ todayDate }: { todayDate: string }) {
  const { lastSeenWeekStart, overview } = useWeeklyReviewStore();
  const review = overview?.latestReview;

  if (
    !review ||
    !isMonday(todayDate) ||
    review.weekStart === lastSeenWeekStart
  ) {
    return null;
  }

  return (
    <div className="mb-4">
      <WeeklyReviewSpotlightBanner
        onDismiss={() => markWeeklyReviewSeen(review.weekStart)}
        onOpenReview={() => {
          markWeeklyReviewSeen(review.weekStart);
          useHistoryStore.setState({ mode: "review" });
          changeTab("history");
        }}
        review={review}
      />
    </div>
  );
}

export function AppReadyShell({
  settings,
  todayState,
}: {
  settings: AppSettings;
  todayState: TodayState;
}) {
  const tab = useAppStore((store) => store.tab);
  const recentHistory = useHistoryStore((store) => store.recentHistory);
  useSettingsAutosave();

  return (
    <HabitCategoryPreferencesProvider
      preferences={settings.categoryPreferences}
    >
      <AppShell
        onTabChange={changeTab}
        rightSidebar={getRightSidebar(tab, todayState, recentHistory)}
        tab={tab}
        topBanner={<WeeklyReviewBanner todayDate={todayState.date} />}
      >
        <Suspense
          fallback={
            <LoadingStateCard
              description="Opening this page."
              title="Loading"
            />
          }
        >
          <CurrentPage settings={settings} tab={tab} todayState={todayState} />
        </Suspense>
      </AppShell>
    </HabitCategoryPreferencesProvider>
  );
}

import { lazy, Suspense } from "react";

import { AppErrorBoundary } from "@/renderer/app/app-error-boundary";
import { AppErrorCard } from "@/renderer/app/app-error-card";
import { AppReadyShell } from "@/renderer/app/app-ready-shell";
import {
  loadApp,
  useAppLifecycle,
} from "@/renderer/app/controller/use-app-lifecycle";
import { LoadingStateCard } from "@/renderer/app/loading-state-card";
import { useAppStore } from "@/renderer/app/state/app-store";
import { useFocusTimer } from "@/renderer/features/focus/hooks/use-focus-timer";
import { useSettingsStore } from "@/renderer/features/settings/state/settings-store";
import { useTodayStore } from "@/renderer/features/today/state/today-store";
import { Toaster } from "@/renderer/shared/components/ui/sonner";
import { useThemeMode } from "@/renderer/shared/hooks/use-theme-mode";
import { createDefaultPomodoroTimerSettings } from "@/shared/domain/settings";

const DEFAULT_TIMER_SETTINGS = createDefaultPomodoroTimerSettings();

const FocusWidget = lazy(async () => {
  const { FocusWidget: Component } =
    await import("@/renderer/features/focus/components/focus-widget/focus-widget");
  return { default: Component };
});

function MainApp() {
  const bootError = useAppStore((store) => store.bootError);
  const todayState = useTodayStore((store) => store.todayState);
  const settingsDraft = useSettingsStore((store) => store.settingsDraft);
  const settings = settingsDraft ?? todayState?.settings;

  useAppLifecycle(todayState?.date);
  useThemeMode(settings?.themeMode ?? "system");
  useFocusTimer(settings ?? DEFAULT_TIMER_SETTINGS);

  if (todayState && settings) {
    return (
      <>
        <AppReadyShell settings={settings} todayState={todayState} />
        <Toaster theme={settings.themeMode} />
      </>
    );
  }

  if (bootError) {
    return (
      <AppErrorCard
        actionLabel="Retry"
        description={bootError}
        onAction={() => void loadApp()}
        title="Zucchini could not start"
      />
    );
  }

  return (
    <LoadingStateCard
      description="Preparing your local habit dashboard."
      fullscreen
      title="Loading"
    />
  );
}

export default function App() {
  const view = new URLSearchParams(window.location.search).get("view");

  if (view === "widget") {
    return (
      <AppErrorBoundary
        description="The focus widget hit an unexpected error. Reload Zucchini to continue your session."
        title="Widget error"
      >
        <Suspense
          fallback={<div className="h-screen w-screen bg-transparent" />}
        >
          <FocusWidget />
        </Suspense>
      </AppErrorBoundary>
    );
  }

  return (
    <AppErrorBoundary
      description="The app hit an unexpected error. Reload Zucchini to continue."
      title="Unexpected app error"
    >
      <MainApp />
    </AppErrorBoundary>
  );
}

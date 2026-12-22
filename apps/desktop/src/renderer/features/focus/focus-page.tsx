import { VisuallyHidden } from "radix-ui";
import { useEffect, useState } from "react";

import {
  loadFocusSessions,
  useFocusStore,
} from "@/renderer/features/focus/state/focus-store";
import { PomodoroSettingsFields } from "@/renderer/shared/components/app/pomodoro-settings/pomodoro-settings-fields/pomodoro-settings-fields";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/renderer/shared/components/ui/dialog";
import type { AppSettings } from "@/shared/domain/settings";

import { FocusSessionList } from "./components/focus-session-list/focus-session-list";
import { FocusTimerCard } from "./components/focus-timer-card/focus-timer-card";

interface FocusPageProps {
  fieldErrors: Partial<Record<keyof AppSettings, string>>;
  onSettingsChange: (settings: AppSettings) => void;
  settings: AppSettings;
  todayDate: string;
}

export function FocusPage({
  fieldErrors,
  onSettingsChange,
  settings,
  todayDate,
}: FocusPageProps) {
  const saveError = useFocusStore((store) => store.saveError);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);

  useEffect(() => {
    void loadFocusSessions();
  }, []);

  return (
    <div className="grid gap-6">
      {saveError ? (
        <div className="rounded-xl border border-destructive/25 bg-destructive/8 px-4 py-3 text-sm text-destructive">
          {saveError}
        </div>
      ) : null}

      <FocusTimerCard
        onOpenSettings={() => setIsSettingsOpen(true)}
        onSettingsChange={onSettingsChange}
        settings={settings}
      />
      <FocusSessionList todayDate={todayDate} />

      <Dialog onOpenChange={setIsSettingsOpen} open={isSettingsOpen}>
        <DialogContent className="max-h-[88vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Pomodoro settings</DialogTitle>
            <VisuallyHidden.Root>
              <DialogDescription>
                Fine-tune your default focus duration, break lengths, and cycle
                cadence. Changes save automatically.
              </DialogDescription>
            </VisuallyHidden.Root>
          </DialogHeader>
          <div className="px-6 pb-6">
            <PomodoroSettingsFields
              fieldErrors={fieldErrors}
              idPrefix="focus-page"
              onChange={onSettingsChange}
              settings={settings}
            />
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}

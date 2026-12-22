import { Bell, ListTodo, Palette, TimerReset } from "lucide-react";

import { AppearanceSettingsCard } from "@/renderer/features/settings/components/appearance-settings-card/appearance-settings-card";
import { CategorySettingsCard } from "@/renderer/features/settings/components/category-settings-card/category-settings-card";
import { DataManagementSettingsCard } from "@/renderer/features/settings/components/data-management-settings-card/data-management-settings-card";
import { FocusQuotaSettingsCard } from "@/renderer/features/settings/components/focus-quota-settings-card/focus-quota-settings-card";
import { PomodoroSettingsCard } from "@/renderer/features/settings/components/pomodoro-settings-card/pomodoro-settings-card";
import { ReminderSettingsCard } from "@/renderer/features/settings/components/reminder-settings-card/reminder-settings-card";
import { SettingsCardHeader } from "@/renderer/features/settings/components/settings-card-header/settings-card-header";
import { UpdateSettingsCard } from "@/renderer/features/settings/components/update-settings-card/update-settings-card";
import { WindDownSettingsCard } from "@/renderer/features/settings/components/wind-down-settings-card/wind-down-settings-card";
import {
  changeSettings,
  useSettingsStore,
} from "@/renderer/features/settings/state/settings-store";
import { HabitManagementContent } from "@/renderer/shared/components/app/habit-management/habit-management-content/habit-management-content";
import { Badge } from "@/renderer/shared/components/ui/badge";
import { Card, CardContent } from "@/renderer/shared/components/ui/card";
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/renderer/shared/components/ui/tabs";
import type { RunTodayCommand } from "@/shared/contracts/ipc/app-command-registry";
import type { FocusQuotaGoalWithStatus } from "@/shared/domain/goal";
import type { Habit } from "@/shared/domain/habit";
import type { AppSettings } from "@/shared/domain/settings";

const SAVE_STATUS = {
  error: {
    label: "Could not save settings. Your changes are still on screen.",
    variant: "destructive",
  },
  idle: null,
  invalid: { label: "Fix highlighted settings", variant: "destructive" },
  pending: { label: "Unsaved changes", variant: "outline" },
  saving: { label: "Saving...", variant: "secondary" },
} as const;

interface SettingsPageProps {
  focusQuotaGoals: FocusQuotaGoalWithStatus[];
  habits: Habit[];
  onCommand: RunTodayCommand;
  onOpenWindDown: () => void;
  settings: AppSettings;
}

export function SettingsPage({
  focusQuotaGoals,
  habits,
  onCommand,
  onOpenWindDown,
  settings,
}: SettingsPageProps) {
  const { fieldErrors, savePhase } = useSettingsStore();
  const saveStatus = SAVE_STATUS[savePhase];
  const cardProps = { fieldErrors, onChange: changeSettings, settings };

  return (
    <>
      {saveStatus ? (
        <div className="fixed right-6 bottom-6 z-50 rounded-full border border-border/60 bg-background/80 p-1 shadow-lg backdrop-blur-md duration-200 animate-in fade-in-0 motion-safe:slide-in-from-bottom-2">
          <Badge variant={saveStatus.variant}>{saveStatus.label}</Badge>
        </div>
      ) : null}

      <Tabs className="w-full" defaultValue="general">
        <TabsList className="mb-6 w-full">
          <TabsTrigger className="flex-1" value="general">
            <Bell className="size-4" />
            General
          </TabsTrigger>
          <TabsTrigger className="flex-1" value="habits">
            <ListTodo className="size-4" />
            Habits
          </TabsTrigger>
          <TabsTrigger className="flex-1" value="pomodoro">
            <TimerReset className="size-4" />
            Pomodoro
          </TabsTrigger>
          <TabsTrigger className="flex-1" value="appearance">
            <Palette className="size-4" />
            Appearance
          </TabsTrigger>
        </TabsList>

        <TabsContent className="grid gap-6" value="general">
          <ReminderSettingsCard {...cardProps} />
          <UpdateSettingsCard />
          <DataManagementSettingsCard {...cardProps} />
        </TabsContent>

        <TabsContent value="pomodoro">
          <PomodoroSettingsCard {...cardProps} />
        </TabsContent>

        <TabsContent value="appearance">
          <AppearanceSettingsCard {...cardProps} />
        </TabsContent>

        <TabsContent className="grid gap-6" value="habits">
          <WindDownSettingsCard
            {...cardProps}
            onOpenWindDown={onOpenWindDown}
          />
          <CategorySettingsCard {...cardProps} />
          <Card>
            <SettingsCardHeader
              description="Create, edit, and reorder your habits."
              icon={ListTodo}
              title="Manage habits"
            />
            <CardContent>
              <HabitManagementContent habits={habits} onCommand={onCommand} />
            </CardContent>
          </Card>
          <FocusQuotaSettingsCard
            focusQuotaGoals={focusQuotaGoals}
            onCommand={onCommand}
          />
        </TabsContent>
      </Tabs>
    </>
  );
}

import { VisuallyHidden } from "radix-ui";
import type { ReactNode } from "react";

import { HabitManagementContent } from "@/renderer/shared/components/app/habit-management/habit-management-content/habit-management-content";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/renderer/shared/components/ui/dialog";
import type { RunTodayCommand } from "@/shared/contracts/ipc/app-command-registry";
import type { Habit } from "@/shared/domain/habit";

interface TodayHabitManagerDialogProps {
  habits: Habit[];
  onCommand: RunTodayCommand;
  trigger: ReactNode;
}

export function TodayHabitManagerDialog({
  habits,
  onCommand,
  trigger,
}: TodayHabitManagerDialogProps) {
  return (
    <Dialog>
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent className="flex max-h-[88vh] flex-col overflow-hidden">
        <DialogHeader>
          <DialogTitle>Manage habits</DialogTitle>
          <VisuallyHidden.Root>
            <DialogDescription>
              Add new habits and adjust names, categories, frequencies, or
              ordering without leaving today&apos;s flow.
            </DialogDescription>
          </VisuallyHidden.Root>
        </DialogHeader>
        <div className="min-h-0 overflow-y-auto p-6">
          <HabitManagementContent habits={habits} onCommand={onCommand} />
        </div>
      </DialogContent>
    </Dialog>
  );
}

import { Timer } from "lucide-react";

import { FocusQuotaGoalForm } from "@/renderer/features/settings/components/focus-quota-goal-form/focus-quota-goal-form";
import { SettingsCardHeader } from "@/renderer/features/settings/components/settings-card-header/settings-card-header";
import { Card, CardContent } from "@/renderer/shared/components/ui/card";
import {
  UNDO_TIMEOUT_MS,
  UndoNotice,
} from "@/renderer/shared/components/ui/undo-notice";
import type { UndoableAction } from "@/renderer/shared/components/ui/undo-notice";
import { useTemporaryState } from "@/renderer/shared/hooks/use-temporary-state";
import type { RunTodayCommand } from "@/shared/contracts/ipc/app-command-registry";
import type { FocusQuotaGoalWithStatus } from "@/shared/domain/goal";

interface FocusQuotaSettingsCardProps {
  focusQuotaGoals: FocusQuotaGoalWithStatus[];
  onCommand: RunTodayCommand;
}

export function FocusQuotaSettingsCard({
  focusQuotaGoals,
  onCommand,
}: FocusQuotaSettingsCardProps) {
  const [undoableAction, setUndoableAction] =
    useTemporaryState<UndoableAction>(UNDO_TIMEOUT_MS);

  const archiveGoal = async ({
    frequency,
    id: goalId,
  }: FocusQuotaGoalWithStatus) => {
    const payload = { goalId };
    if (await onCommand({ payload, type: "focusQuotaGoal.archive" })) {
      setUndoableAction({
        message: `Archived ${frequency} focus quota.`,
        undo: () =>
          void onCommand({ payload, type: "focusQuotaGoal.unarchive" }),
      });
    }
  };

  return (
    <Card>
      <SettingsCardHeader
        description="Set weekly and monthly focus targets."
        icon={Timer}
        title="Focus quota"
      />
      <CardContent className="grid gap-3">
        <div className="grid gap-4 md:grid-cols-2">
          {(["weekly", "monthly"] as const).map((frequency) => {
            const goal = focusQuotaGoals.find(
              (candidate) => candidate.frequency === frequency
            );
            return (
              <FocusQuotaGoalForm
                frequency={frequency}
                key={`${frequency}-${goal?.id}`}
                onArchive={() => {
                  if (goal) {
                    void archiveGoal(goal);
                  }
                }}
                onSave={(targetMinutes) =>
                  void onCommand({
                    payload: { frequency, targetMinutes },
                    type: "focusQuotaGoal.upsert",
                  })
                }
                targetMinutes={goal?.targetMinutes}
              />
            );
          })}
        </div>
        <UndoNotice
          action={undoableAction}
          onClose={() => setUndoableAction(null)}
        />
      </CardContent>
    </Card>
  );
}

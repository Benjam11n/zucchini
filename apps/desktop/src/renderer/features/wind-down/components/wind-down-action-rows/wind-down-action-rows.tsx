import { Archive, Pencil } from "lucide-react";
import { useState } from "react";

import { Button } from "@/renderer/shared/components/ui/button";
import { ConfirmIconButton } from "@/renderer/shared/components/ui/confirm-icon-button";
import { HabitListEmptyState } from "@/renderer/shared/components/ui/habit-list";
import { HabitListItem } from "@/renderer/shared/components/ui/habit-list-item";
import { Input } from "@/renderer/shared/components/ui/input";
import type { RunTodayCommand } from "@/shared/contracts/ipc/app-command-registry";
import type { WindDownActionWithStatus } from "@/shared/domain/wind-down";

interface WindDownActionRowsProps {
  actions: WindDownActionWithStatus[];
  onCommand: RunTodayCommand;
}

export function WindDownActionRows({
  actions,
  onCommand,
}: WindDownActionRowsProps) {
  const [editingActionId, setEditingActionId] = useState<number | null>(null);

  if (actions.length === 0) {
    return <HabitListEmptyState>No wind down actions yet.</HabitListEmptyState>;
  }

  const rename = (action: WindDownActionWithStatus, value: string) => {
    const name = value.trim();
    setEditingActionId(null);
    if (name && name !== action.name) {
      void onCommand({
        payload: { actionId: action.id, name },
        type: "windDown.renameAction",
      });
    }
  };

  return (
    <div className="grid gap-px">
      {actions.map((action) =>
        editingActionId === action.id ? (
          <Input
            aria-label={`Name of ${action.name}`}
            autoFocus
            defaultValue={action.name}
            key={action.id}
            onBlur={(event) => rename(action, event.currentTarget.value)}
            onFocus={(event) => event.currentTarget.select()}
            onKeyDown={(event) => {
              if (event.key === "Enter") {
                event.currentTarget.blur();
              }
            }}
          />
        ) : (
          <HabitListItem
            habit={{ ...action, category: "productivity" }}
            key={action.id}
            onToggle={() =>
              void onCommand({
                payload: { actionId: action.id },
                type: "windDown.toggleAction",
              })
            }
            trailingActions={
              <>
                <Button
                  aria-label={`Edit ${action.name}`}
                  onClick={() => setEditingActionId(action.id)}
                  size="icon-sm"
                  type="button"
                  variant="ghost"
                >
                  <Pencil className="size-3.5" />
                </Button>
                <ConfirmIconButton
                  icon={Archive}
                  label={`Delete ${action.name}`}
                  onConfirm={() =>
                    void onCommand({
                      payload: { actionId: action.id },
                      type: "windDown.deleteAction",
                    })
                  }
                />
              </>
            }
          />
        )
      )}
    </div>
  );
}

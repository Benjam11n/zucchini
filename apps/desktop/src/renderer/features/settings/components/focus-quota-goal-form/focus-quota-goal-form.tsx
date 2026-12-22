import { Archive } from "lucide-react";
import { useState } from "react";

import { Button } from "@/renderer/shared/components/ui/button";
import { ConfirmIconButton } from "@/renderer/shared/components/ui/confirm-icon-button";
import { Input } from "@/renderer/shared/components/ui/input";
import { Label } from "@/renderer/shared/components/ui/label";
import { FOCUS_QUOTA_MINUTES_RANGE } from "@/shared/domain/goal";
import type { GoalFrequency } from "@/shared/domain/goal";

const FREQUENCY_LABELS = { monthly: "Monthly", weekly: "Weekly" };

interface FocusQuotaGoalFormProps {
  frequency: GoalFrequency;
  onArchive: () => void;
  onSave: (targetMinutes: number) => void;
  targetMinutes: number | undefined;
}

export function FocusQuotaGoalForm({
  frequency,
  onArchive,
  onSave,
  targetMinutes,
}: FocusQuotaGoalFormProps) {
  const [minutes, setMinutes] = useState(targetMinutes?.toString() ?? "");
  const inputId = `focus-quota-${frequency}`;
  const label = FREQUENCY_LABELS[frequency];

  return (
    <form
      className="grid gap-2"
      onSubmit={(event) => {
        event.preventDefault();
        onSave(Number(minutes));
      }}
    >
      <Label htmlFor={inputId}>{label}</Label>
      <div className="flex items-center gap-2">
        <Input
          {...FOCUS_QUOTA_MINUTES_RANGE[frequency]}
          aria-label={`${label} focus quota in minutes`}
          className="h-9 flex-1"
          id={inputId}
          onChange={(event) => setMinutes(event.target.value)}
          placeholder="Minutes"
          required
          type="number"
          value={minutes}
        />
        {targetMinutes === undefined ? null : (
          <ConfirmIconButton
            icon={Archive}
            label={`Archive ${label} focus quota`}
            onConfirm={onArchive}
          />
        )}
        <Button className="h-9 px-3" disabled={minutes === ""} type="submit">
          {targetMinutes === undefined ? "Add" : "Save"}
        </Button>
      </div>
    </form>
  );
}

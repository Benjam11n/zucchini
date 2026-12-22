import { Plus } from "lucide-react";
import { useEffect, useRef, useState } from "react";

import { HabitOptionsFields } from "@/renderer/shared/components/app/habit-management/habit-options-fields/habit-options-fields";
import { Button } from "@/renderer/shared/components/ui/button";
import { Input } from "@/renderer/shared/components/ui/input";
import { Label } from "@/renderer/shared/components/ui/label";
import { useTemporaryState } from "@/renderer/shared/hooks/use-temporary-state";
import type { RunTodayCommand } from "@/shared/contracts/ipc/app-command-registry";
import {
  DEFAULT_HABIT_CATEGORY,
  DEFAULT_HABIT_FREQUENCY,
  MAX_HABIT_NAME_LENGTH,
  normalizeHabitTargetCount,
} from "@/shared/domain/habit";
import type { Habit } from "@/shared/domain/habit";

const FEEDBACK_TIMEOUT_MS = 2200;

type HabitDraft = Pick<
  Habit,
  "category" | "frequency" | "name" | "selectedWeekdays" | "targetCount"
>;

const EMPTY_DRAFT: HabitDraft = {
  category: DEFAULT_HABIT_CATEGORY,
  frequency: DEFAULT_HABIT_FREQUENCY,
  name: "",
  selectedWeekdays: null,
  targetCount: 1,
};

export function NewHabitForm({ onCommand }: { onCommand: RunTodayCommand }) {
  const nameInputRef = useRef<HTMLInputElement>(null);
  const [draft, setDraft] = useState(EMPTY_DRAFT);
  const [addedName, setAddedName] =
    useTemporaryState<string>(FEEDBACK_TIMEOUT_MS);
  const name = draft.name.trim();

  const change = (patch: Partial<HabitDraft>) =>
    setDraft((current) => ({ ...current, ...patch }));

  useEffect(() => nameInputRef.current?.focus(), []);

  return (
    <form
      className="grid gap-3 rounded-xl border border-border/70 bg-card p-4"
      onSubmit={async (event) => {
        event.preventDefault();
        const isCreated = await onCommand({
          payload: { ...draft, name },
          type: "habit.create",
        });
        if (isCreated) {
          setDraft(EMPTY_DRAFT);
          setAddedName(name);
          nameInputRef.current?.focus();
        }
      }}
    >
      <Label
        className="text-xs font-medium text-muted-foreground"
        htmlFor="new-habit"
      >
        Name
      </Label>
      <div className="flex gap-3">
        <Input
          className="h-10"
          id="new-habit"
          maxLength={MAX_HABIT_NAME_LENGTH}
          onChange={(event) => change({ name: event.target.value })}
          placeholder="Eat zucchini..."
          ref={nameInputRef}
          value={draft.name}
        />
        <Button className="h-10 px-4" disabled={name === ""} type="submit">
          <Plus className="size-4" />
          Add habit
        </Button>
      </div>

      <HabitOptionsFields
        onCategoryChange={(category) => change({ category })}
        onFrequencyChange={(frequency) =>
          change({
            frequency,
            selectedWeekdays: null,
            targetCount: normalizeHabitTargetCount(
              frequency,
              draft.targetCount
            ),
          })
        }
        onTargetCountChange={(targetCount) => change({ targetCount })}
        onWeekdaysChange={(selectedWeekdays) => change({ selectedWeekdays })}
        options={draft}
      />

      {addedName ? (
        <output className="text-xs font-medium text-primary">
          Added &quot;{addedName}&quot;.
        </output>
      ) : null}
    </form>
  );
}

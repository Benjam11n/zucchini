import { Plus } from "lucide-react";
import { useState } from "react";

import { Button } from "@/renderer/shared/components/ui/button";
import { Input } from "@/renderer/shared/components/ui/input";
import type { RunTodayCommand } from "@/shared/contracts/ipc/app-command-registry";

export function WindDownActionForm({
  onCommand,
}: {
  onCommand: RunTodayCommand;
}) {
  const [name, setName] = useState("");

  return (
    <form
      className="flex flex-col gap-3 sm:flex-row"
      onSubmit={async (event) => {
        event.preventDefault();
        const isCreated = await onCommand({
          payload: { name: name.trim() },
          type: "windDown.createAction",
        });
        if (isCreated) {
          setName("");
        }
      }}
    >
      <Input
        aria-label="New wind down action"
        onChange={(event) => setName(event.currentTarget.value)}
        placeholder="Read a book..."
        value={name}
      />
      <Button disabled={name.trim() === ""} type="submit">
        <Plus className="size-4" />
        Add action
      </Button>
    </form>
  );
}

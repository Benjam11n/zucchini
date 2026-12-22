import { Button } from "@/renderer/shared/components/ui/button";

export const UNDO_TIMEOUT_MS = 5000;

export interface UndoableAction {
  message: string;
  undo: () => void;
}

export function UndoNotice({
  action,
  onClose,
}: {
  action: UndoableAction | null;
  onClose: () => void;
}) {
  if (!action) {
    return null;
  }

  return (
    <output className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-primary/25 bg-primary/10 px-3 py-2 text-xs">
      {action.message}
      <Button
        onClick={() => {
          onClose();
          action.undo();
        }}
        size="xs"
        type="button"
        variant="secondary"
      >
        Undo
      </Button>
    </output>
  );
}

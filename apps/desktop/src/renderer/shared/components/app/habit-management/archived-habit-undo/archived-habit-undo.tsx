interface ArchivedHabitUndoProps {
  habitName: string;
  onUndo: () => Promise<void>;
}

export function ArchivedHabitUndo({
  habitName,
  onUndo,
}: ArchivedHabitUndoProps) {
  return (
    <div className="flex items-center justify-between gap-3 rounded-xl border border-dashed border-primary/30 bg-primary/6 px-4 py-3 text-sm">
      <div className="min-w-0">
        <p className="truncate text-foreground">Archived {habitName}</p>
        <p className="text-xs text-muted-foreground">
          Undo is available for a few seconds.
        </p>
      </div>
      <button
        className="shrink-0 rounded-md bg-secondary px-2.5 py-1 text-xs font-medium text-secondary-foreground transition-colors hover:bg-secondary/80"
        onClick={async () => {
          await onUndo();
        }}
        type="button"
      >
        Undo
      </button>
    </div>
  );
}

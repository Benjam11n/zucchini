import { ChevronDown, Clock3, PauseCircle } from "lucide-react";
import { useId, useState } from "react";

import { FocusRunTimeline } from "@/renderer/features/focus/components/focus-run-timeline/focus-run-timeline";
import type { FocusRun } from "@/renderer/features/focus/lib/focus-session-groups";
import { Badge } from "@/renderer/shared/components/ui/badge";
import { Button } from "@/renderer/shared/components/ui/button";
import { cn } from "@/renderer/shared/lib/class-names";
import { formatIsoDateTime, formatIsoTime } from "@/shared/domain/date-format";
import { toFocusMinutes } from "@/shared/domain/focus-session";
import type { FocusSession } from "@/shared/domain/focus-session";

const formatRange = (startedAt: string, completedAt: string) =>
  `${formatIsoTime(startedAt)} - ${formatIsoTime(completedAt)}`;

const formatCount = (count: number, noun: string) =>
  `${count} ${noun}${count === 1 ? "" : "s"}`;

function FocusEntryRow({
  entry,
  previousEntry,
}: {
  entry: FocusSession;
  previousEntry: FocusSession | undefined;
}) {
  const gapMinutes = previousEntry
    ? Math.round(
        (Date.parse(entry.startedAt) - Date.parse(previousEntry.completedAt)) /
          60_000
      )
    : 0;

  return (
    <li className="flex items-center justify-between gap-3 rounded-md border border-border/50 bg-background/70 px-3 py-2">
      <span className="flex items-center gap-2 text-sm">
        <Clock3 className="size-4 text-primary/80" />
        {formatRange(entry.startedAt, entry.completedAt)}
      </span>
      <span className="flex items-center gap-2 text-xs text-muted-foreground">
        <span>
          {entry.entryKind === "partial" ? "Partial · " : ""}
          {toFocusMinutes(entry.durationSeconds)} min
        </span>
        {gapMinutes > 0 ? (
          <span className="inline-flex items-center gap-1">
            <PauseCircle className="size-3.5" />
            {gapMinutes}m gap
          </span>
        ) : null}
      </span>
    </li>
  );
}

export function FocusRunCard({ run }: { run: FocusRun }) {
  const [isExpanded, setIsExpanded] = useState(false);
  const detailsId = useId();
  const [firstEntry] = run.entries;
  const lastEntry = run.entries.at(-1);

  if (!firstEntry || !lastEntry) {
    return null;
  }

  return (
    <article className="space-y-4 rounded-md border border-border/60 bg-muted/20 p-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="space-y-1">
          <p className="text-sm font-semibold">
            {formatIsoDateTime(lastEntry.completedAt, "shortDate")},{" "}
            {formatRange(firstEntry.startedAt, lastEntry.completedAt)}
          </p>
          <p className="text-xs text-muted-foreground">
            {run.spanMinutes} min session window
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="outline">
            {formatCount(toFocusMinutes(run.focusSeconds), "focused minute")}
          </Badge>
          {run.hasPartialEntry ? (
            <Badge className="border-amber-500/40" variant="outline">
              Interrupted
            </Badge>
          ) : null}
          {run.pauseCount > 0 ? <Badge variant="outline">Paused</Badge> : null}
        </div>
      </div>

      <FocusRunTimeline run={run} />

      <div className="flex items-center justify-between gap-3">
        <p className="text-xs text-muted-foreground">
          {[
            formatCount(run.completedCount, "completed loop"),
            run.breakCount > 0 && formatCount(run.breakCount, "break"),
            run.pauseCount > 0 && formatCount(run.pauseCount, "pause"),
          ]
            .filter(Boolean)
            .join(" · ")}
        </p>
        <Button
          aria-controls={detailsId}
          aria-expanded={isExpanded}
          onClick={() => setIsExpanded(!isExpanded)}
          size="sm"
          type="button"
          variant="outline"
        >
          {isExpanded ? "Hide details" : "Show details"}
          <ChevronDown
            className={cn(
              "size-4 transition-transform",
              isExpanded && "rotate-180"
            )}
          />
        </Button>
      </div>

      {isExpanded ? (
        <ul className="grid gap-2" id={detailsId}>
          {run.entries.map((entry, index) => (
            <FocusEntryRow
              entry={entry}
              key={entry.id}
              previousEntry={run.entries[index - 1]}
            />
          ))}
        </ul>
      ) : null}
    </article>
  );
}

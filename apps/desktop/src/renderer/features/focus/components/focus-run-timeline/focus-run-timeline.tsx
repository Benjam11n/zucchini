import type { FocusRun } from "@/renderer/features/focus/lib/focus-session-groups";
import { cn } from "@/renderer/shared/lib/class-names";

const SEGMENT_KINDS = {
  break: { className: "bg-amber-400/80", label: "break" },
  focus: { className: "bg-primary/85", label: "focus" },
  partial: { className: "bg-primary/45", label: "partial focus" },
  pause: { className: "bg-slate-400/70", label: "pause" },
};

export function FocusRunTimeline({ run }: { run: FocusRun }) {
  return (
    <div className="relative h-3 overflow-hidden rounded-full bg-muted/70">
      {run.segments.map(({ durationMinutes, id, kind, startOffsetMinutes }) => {
        const label = `${durationMinutes} minute ${SEGMENT_KINDS[kind].label}`;

        return (
          <div
            aria-label={label}
            className={cn(
              "absolute h-full min-w-1 rounded-full",
              SEGMENT_KINDS[kind].className
            )}
            key={id}
            role="img"
            style={{
              left: `${(startOffsetMinutes / run.spanMinutes) * 100}%`,
              width: `${(durationMinutes / run.spanMinutes) * 100}%`,
            }}
            title={label}
          />
        );
      })}
    </div>
  );
}

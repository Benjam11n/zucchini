import { describeContribution } from "@/renderer/features/history/lib/history-contributions";
import type {
  ContributionCell,
  ContributionIntensity,
} from "@/renderer/features/history/lib/history-contributions";
import { Tooltip } from "@/renderer/shared/components/ui/tooltip";
import { cn } from "@/renderer/shared/lib/class-names";
import { formatDateKey } from "@/shared/domain/date-format";

interface ContributionSquareProps {
  cell: ContributionCell;
  isSelected: boolean;
  onSelect: () => void;
}

const INTENSITY_CLASS_NAMES: Record<ContributionIntensity, string> = {
  0: "border-border/60 bg-transparent",
  1: "border-primary/20 bg-primary/15",
  2: "border-primary/35 bg-primary/30",
  3: "border-primary/50 bg-primary/55",
  4: "border-primary/70 bg-primary/85",
};

function getSquareClassName({ intensity, status }: ContributionCell): string {
  if (status === "complete") {
    return "border-primary/80 bg-primary";
  }
  if (status === "freeze") {
    return "border-sky-500/85 bg-sky-400/85";
  }
  return INTENSITY_CLASS_NAMES[intensity];
}

export function ContributionSquare({
  cell,
  isSelected,
  onSelect,
}: ContributionSquareProps) {
  const dateLabel = formatDateKey(cell.date, "fullDateWithDayShort");
  const { completion, detail } = describeContribution(cell);

  return (
    <Tooltip
      className="max-w-[220px] rounded-md border border-border/60 bg-card px-3 py-2 text-card-foreground shadow-lg"
      content={
        <div className="space-y-1">
          <p className="ui-eyebrow text-[11px]">{dateLabel}</p>
          <p className="text-sm font-medium text-foreground">{completion}</p>
          <p className="text-xs text-muted-foreground">{detail}</p>
        </div>
      }
    >
      <button
        aria-label={`Select ${dateLabel}: ${completion}. ${detail}`}
        className={cn(
          "size-3.5 rounded-[2px] border transition-[translate,scale] outline-none motion-safe:hover:-translate-y-0.5 motion-safe:active:scale-[0.985] focus-visible:ring-2 focus-visible:ring-ring/60 focus-visible:ring-offset-2 focus-visible:ring-offset-card",
          getSquareClassName(cell),
          cell.isToday && "ring-1 ring-ring/60 ring-offset-1 ring-offset-card",
          isSelected && "ring-1 ring-primary ring-offset-1"
        )}
        disabled={cell.status === "empty"}
        onClick={onSelect}
        type="button"
      />
    </Tooltip>
  );
}

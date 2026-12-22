import { useMemo } from "react";

import { ContributionSquare } from "@/renderer/features/history/components/contribution-square/contribution-square";
import { buildContributionCells } from "@/renderer/features/history/lib/history-contributions";
import type { HistorySummaryDay } from "@/shared/domain/history";

interface ContributionGraphProps {
  history: HistorySummaryDay[];
  selectedDate: string | undefined;
  todayDate: string;
  year: number;
  onSelectDate: (date: string) => void;
}

export function ContributionGraph({
  history,
  onSelectDate,
  selectedDate,
  todayDate,
  year,
}: ContributionGraphProps) {
  const cells = useMemo(
    () => buildContributionCells(history, year, todayDate),
    [history, todayDate, year]
  );

  return (
    <div className="overflow-x-auto rounded-lg border border-border/70 bg-card/45 px-4 py-3">
      <div className="grid w-max grid-flow-col grid-rows-7 gap-x-1.5 gap-y-1">
        {cells.map((cell) => (
          <ContributionSquare
            cell={cell}
            isSelected={cell.date === selectedDate}
            key={cell.date}
            onSelect={() => onSelectDate(cell.date)}
          />
        ))}
      </div>
    </div>
  );
}

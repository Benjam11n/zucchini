import { ChevronDown, ChevronLeft, ChevronRight } from "lucide-react";

import { Button } from "@/renderer/shared/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/renderer/shared/components/ui/dropdown-menu";
import { TabsList, TabsTrigger } from "@/renderer/shared/components/ui/tabs";
import { formatDateKey } from "@/shared/domain/date-format";
import { addMonths } from "@/shared/domain/date-key";

interface HistoryPageHeaderProps {
  isTimeline: boolean;
  month: string;
  years: number[];
  onSelectMonth: (month: string) => void;
}

export function HistoryPageHeader({
  isTimeline,
  month,
  years,
  onSelectMonth,
}: HistoryPageHeaderProps) {
  const year = month.slice(0, 4);
  const previousMonth = addMonths(`${month}-01`, -1).slice(0, 7);
  const nextMonth = addMonths(`${month}-01`, 1).slice(0, 7);
  const isInHistory = (otherMonth: string) =>
    otherMonth.startsWith(year) ||
    years.includes(Number(otherMonth.slice(0, 4)));

  return (
    <div className="flex flex-wrap items-center gap-4">
      <h1 className="text-3xl font-semibold tracking-tight text-foreground">
        History
      </h1>
      <TabsList className="rounded-lg">
        <TabsTrigger className="h-7 px-3 text-xs" value="timeline">
          Timeline
        </TabsTrigger>
        <TabsTrigger className="h-7 px-3 text-xs" value="review">
          Review
        </TabsTrigger>
      </TabsList>
      {isTimeline ? (
        <div className="ml-auto flex flex-wrap items-center justify-end gap-2">
          <div className="flex items-center gap-1 rounded-lg border border-border/70 bg-background/45 px-1">
            <Button
              aria-label="Show previous month"
              disabled={!isInHistory(previousMonth)}
              onClick={() => onSelectMonth(previousMonth)}
              size="icon-sm"
              type="button"
              variant="ghost"
            >
              <ChevronLeft className="size-4" />
            </Button>
            <span className="min-w-20 text-center text-sm font-medium text-muted-foreground">
              {formatDateKey(`${month}-01`, "month")}
            </span>
            <Button
              aria-label="Show next month"
              disabled={!isInHistory(nextMonth)}
              onClick={() => onSelectMonth(nextMonth)}
              size="icon-sm"
              type="button"
              variant="ghost"
            >
              <ChevronRight className="size-4" />
            </Button>
          </div>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button size="sm" type="button" variant="outline">
                {year}
                <ChevronDown className="size-3.5" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              {years.map((otherYear) => (
                <DropdownMenuItem
                  key={otherYear}
                  onClick={() => onSelectMonth(`${otherYear}${month.slice(4)}`)}
                >
                  {otherYear}
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      ) : null}
    </div>
  );
}

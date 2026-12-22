import { WeeklyReviewChartCard } from "@/renderer/features/weekly-review/components/weekly-review-chart-card/weekly-review-chart-card";
import { HabitCategoryMarker } from "@/renderer/shared/components/ui/habit-category-marker";
import { useHabitCategoryPreferences } from "@/renderer/shared/providers/habit-category-preferences";
import type { WeeklyReviewHabitHeatmapRow } from "@/shared/domain/weekly-review";

import { HeatmapCell } from "../heatmap-cell/heatmap-cell";

interface WeeklyReviewHabitChartProps {
  heatmapRows: WeeklyReviewHabitHeatmapRow[];
}

export function WeeklyReviewHabitChart({
  heatmapRows,
}: WeeklyReviewHabitChartProps) {
  const categoryPreferences = useHabitCategoryPreferences();

  return (
    <WeeklyReviewChartCard title="Habit completion">
      {heatmapRows.length === 0 ? (
        <div className="rounded-md border border-dashed border-border/60 bg-background/40 px-4 py-6 text-sm text-muted-foreground">
          No daily habit activity for this week.
        </div>
      ) : (
        <div className="max-h-[26.25rem] min-h-60 overflow-auto pr-2">
          <div className="min-w-[35rem]">
            <div className="sticky top-0 z-10 grid grid-cols-[minmax(10rem,1fr)_repeat(7,1.75rem)_5.75rem] gap-2 border-border/70 border-b bg-card/95 pb-2 text-[0.68rem] text-muted-foreground backdrop-blur">
              <div>Habit</div>
              {heatmapRows[0]?.cells.map(({ weekdayLabel }) => (
                <div className="text-center" key={weekdayLabel}>
                  {weekdayLabel}
                </div>
              ))}
              <div className="text-right">Total</div>
            </div>
            <div className="grid gap-1 pt-2">
              {heatmapRows.map((row) => {
                const categoryLabel = categoryPreferences[row.category].label;

                return (
                  <div
                    aria-label={`${row.name}, ${categoryLabel}: ${row.completedOpportunities} of ${row.opportunities} opportunities, ${row.completionRate}%`}
                    className="grid grid-cols-[minmax(10rem,1fr)_repeat(7,1.75rem)_5.75rem] items-center gap-2 rounded-md px-1 py-1.5 hover:bg-muted/25"
                    key={row.habitId}
                  >
                    <div className="flex min-w-0 items-center gap-2">
                      <HabitCategoryMarker category={row.category} />
                      <span
                        className="truncate text-sm font-medium"
                        title={row.name}
                      >
                        {row.name}
                      </span>
                    </div>
                    {row.cells.map((cell) => (
                      <HeatmapCell
                        cell={cell}
                        habitName={row.name}
                        key={`${row.habitId}-${cell.date}`}
                      />
                    ))}
                    <div className="text-right">
                      <div className="text-sm font-medium tabular-nums">
                        {row.completedOpportunities}/{row.opportunities}
                      </div>
                      <div className="text-[0.68rem] text-muted-foreground tabular-nums">
                        {row.completionRate}%
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </WeeklyReviewChartCard>
  );
}

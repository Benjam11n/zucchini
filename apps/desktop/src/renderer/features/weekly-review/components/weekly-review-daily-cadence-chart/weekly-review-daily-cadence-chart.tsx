import { WeeklyReviewChartCard } from "@/renderer/features/weekly-review/components/weekly-review-chart-card/weekly-review-chart-card";
import { Tooltip } from "@/renderer/shared/components/ui/tooltip";
import type { WeeklyReview } from "@/shared/domain/weekly-review";

export function WeeklyReviewDailyCadenceChart({
  review,
}: {
  review: WeeklyReview;
}) {
  return (
    <WeeklyReviewChartCard title="Daily cadence">
      <div className="flex h-60 gap-3">
        {review.dailyCadence.map(
          ({ completionRate, date, label, shortLabel }) => {
            const description = `${label}: ${
              completionRate === null
                ? "no tracked habits"
                : `${completionRate}% completion`
            }`;

            return (
              <div
                className="flex flex-1 flex-col items-center gap-2"
                key={date}
              >
                <Tooltip content={description}>
                  <div
                    aria-label={description}
                    className="flex w-full max-w-10 flex-1 items-end rounded-md bg-muted/40 outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    role="img"
                    // Shows the tooltip to keyboard users.
                    // oxlint-disable-next-line jsx-a11y/no-noninteractive-tabindex
                    tabIndex={0}
                  >
                    <div
                      className="w-full rounded-md bg-chart-1"
                      style={{ height: `${completionRate ?? 0}%` }}
                    />
                  </div>
                </Tooltip>
                <span className="text-xs text-muted-foreground">
                  {shortLabel}
                </span>
              </div>
            );
          }
        )}
      </div>
    </WeeklyReviewChartCard>
  );
}

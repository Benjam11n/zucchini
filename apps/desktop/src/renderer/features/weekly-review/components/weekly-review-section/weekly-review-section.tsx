import { useEffect } from "react";

import { WeeklyReviewDailyCadenceChart } from "@/renderer/features/weekly-review/components/weekly-review-daily-cadence-chart/weekly-review-daily-cadence-chart";
import { WeeklyReviewHabitChart } from "@/renderer/features/weekly-review/components/weekly-review-habit-chart/weekly-review-habit-chart";
import { WeeklyReviewHeroCard } from "@/renderer/features/weekly-review/components/weekly-review-hero-card/weekly-review-hero-card";
import { WeeklyReviewMostMissedCard } from "@/renderer/features/weekly-review/components/weekly-review-most-missed-card/weekly-review-most-missed-card";
import { WeeklyReviewTrendChart } from "@/renderer/features/weekly-review/components/weekly-review-trend-chart/weekly-review-trend-chart";
import {
  loadWeeklyReviewOverview,
  selectWeeklyReview,
  useWeeklyReviewStore,
} from "@/renderer/features/weekly-review/state/weekly-review-store";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/renderer/shared/components/ui/card";
import { Spinner } from "@/renderer/shared/components/ui/spinner";

export function WeeklyReviewSection() {
  const { error, overview, review } = useWeeklyReviewStore();

  useEffect(() => {
    void loadWeeklyReviewOverview();
  }, []);

  if (!overview && !error) {
    return (
      <Card>
        <CardContent className="flex items-center gap-3 px-6 py-8 text-sm text-muted-foreground">
          <Spinner className="size-4 text-primary/70" />
          Building weekly review…
        </CardContent>
      </Card>
    );
  }

  if (!review) {
    if (error) {
      return (
        <Card>
          <CardHeader>
            <CardDescription>Weekly Review</CardDescription>
            <CardTitle>Could not load weekly review</CardTitle>
          </CardHeader>
          <CardContent className="text-sm text-muted-foreground">
            {error}
          </CardContent>
        </Card>
      );
    }

    return (
      <Card>
        <CardHeader>
          <CardDescription>Weekly Review</CardDescription>
          <CardTitle>Not enough history yet</CardTitle>
        </CardHeader>
        <CardContent className="text-sm text-muted-foreground">
          Finish a full Monday-Sunday cycle to unlock weekly review cards and
          charts.
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="grid gap-4">
      {error ? (
        <div className="rounded-xl border border-destructive/30 bg-destructive/8 px-4 py-3 text-sm text-destructive">
          {error}
        </div>
      ) : null}

      <WeeklyReviewHeroCard
        availableWeeks={overview?.availableWeeks ?? []}
        onSelectWeek={selectWeeklyReview}
        review={review}
      />

      <div className="grid gap-4 xl:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)]">
        <WeeklyReviewDailyCadenceChart review={review} />
        <WeeklyReviewTrendChart trend={overview?.trend ?? []} />
      </div>

      <div className="grid gap-4 xl:grid-cols-[minmax(0,1.25fr)_minmax(300px,0.75fr)]">
        <WeeklyReviewHabitChart heatmapRows={review.habitHeatmapRows} />
        <WeeklyReviewMostMissedCard habits={review.mostMissedHabits} />
      </div>
    </div>
  );
}

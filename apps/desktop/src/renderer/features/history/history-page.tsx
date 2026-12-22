import { useEffect, useState } from "react";

import { ContributionGraph } from "@/renderer/features/history/components/contribution-graph/contribution-graph";
import { HistoryPageHeader } from "@/renderer/features/history/components/history-page-header/history-page-header";
import { HistorySidebar } from "@/renderer/features/history/components/history-sidebar/history-sidebar";
import { HistoryTimelineContent } from "@/renderer/features/history/components/history-timeline-content/history-timeline-content";
import {
  loadHistoryYear,
  loadHistoryYears,
  useHistoryStore,
} from "@/renderer/features/history/state/history-store";
import type { HistoryMode } from "@/renderer/features/history/state/history-store";
import { useHistoryMonth } from "@/renderer/features/history/state/use-history-month";
import { WeeklyReviewSection } from "@/renderer/features/weekly-review/components/weekly-review-section/weekly-review-section";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/renderer/shared/components/ui/dialog";
import { Tabs, TabsContent } from "@/renderer/shared/components/ui/tabs";
import { useMediaQuery } from "@/renderer/shared/hooks/use-media-query";

export function HistoryPage({ todayDate }: { todayDate: string }) {
  const { error, historyByYear, historyYears, mode } = useHistoryStore();
  const { days, month, selectedDay } = useHistoryMonth();
  const isNarrow = useMediaQuery("(max-width: 1023px)");
  const [isSummaryOpen, setIsSummaryOpen] = useState(false);
  const year = Number(month.slice(0, 4));

  useEffect(() => {
    void loadHistoryYears();
  }, [todayDate]);

  useEffect(() => {
    void loadHistoryYear(year);
  }, [todayDate, year]);

  const selectDate = (selection: string) => {
    useHistoryStore.setState({ selection });
    setIsSummaryOpen(true);
  };

  return (
    <>
      <Tabs
        className="w-full"
        onValueChange={(value) =>
          useHistoryStore.setState({ mode: value as HistoryMode })
        }
        value={mode}
      >
        <div className="grid gap-6">
          <section className="grid gap-5">
            <HistoryPageHeader
              isTimeline={mode === "timeline"}
              month={month}
              onSelectMonth={(selection) =>
                useHistoryStore.setState({ selection })
              }
              years={historyYears}
            />

            {error ? (
              <div className="rounded-md border border-destructive/30 bg-destructive/8 px-4 py-3 text-sm text-destructive">
                {error}
              </div>
            ) : null}
            {mode === "timeline" ? (
              <ContributionGraph
                history={historyByYear[year] ?? []}
                onSelectDate={selectDate}
                selectedDate={selectedDay?.date}
                todayDate={todayDate}
                year={year}
              />
            ) : null}
          </section>

          <TabsContent value="timeline">
            <HistoryTimelineContent
              days={days}
              month={month}
              onSelectDate={selectDate}
              selectedDate={selectedDay?.date}
              todayDate={todayDate}
            />
          </TabsContent>

          <TabsContent value="review">
            <WeeklyReviewSection />
          </TabsContent>
        </div>
      </Tabs>
      <Dialog
        onOpenChange={setIsSummaryOpen}
        open={isNarrow && mode === "timeline" && isSummaryOpen}
      >
        <DialogContent className="max-h-[88vh] w-[min(92vw,24rem)] overflow-y-auto">
          <DialogHeader className="sr-only">
            <DialogTitle>History day summary</DialogTitle>
            <DialogDescription>
              Selected day metrics and month trend.
            </DialogDescription>
          </DialogHeader>
          <div className="p-5">
            <HistorySidebar todayDate={todayDate} />
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}

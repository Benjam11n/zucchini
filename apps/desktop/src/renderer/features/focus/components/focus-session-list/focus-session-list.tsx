import { FocusRunCard } from "@/renderer/features/focus/components/focus-run-card/focus-run-card";
import { buildFocusRuns } from "@/renderer/features/focus/lib/focus-session-groups";
import {
  loadFocusSessions,
  useFocusStore,
} from "@/renderer/features/focus/state/focus-store";
import { Button } from "@/renderer/shared/components/ui/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/renderer/shared/components/ui/card";
import { Spinner } from "@/renderer/shared/components/ui/spinner";
import { toFocusMinutes } from "@/shared/domain/focus-session";
import type { FocusSession } from "@/shared/domain/focus-session";

function TodaySummary({ sessions }: { sessions: FocusSession[] }) {
  const completedCount = sessions.filter(
    ({ entryKind }) => entryKind === "completed"
  ).length;
  const minutes = toFocusMinutes(
    sessions.reduce((total, { durationSeconds }) => total + durationSeconds, 0)
  );

  return (
    <div className="flex flex-wrap gap-3 text-sm text-muted-foreground">
      <span>
        {completedCount} completed loop{completedCount === 1 ? "" : "s"} today
      </span>
      <span>
        {minutes} focused minute{minutes === 1 ? "" : "s"}
      </span>
    </div>
  );
}

function FocusRuns({ sessions }: { sessions: FocusSession[] }) {
  const timerState = useFocusStore((store) => store.timerState);

  if (sessions.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-border py-10 text-center">
        <p className="text-sm text-muted-foreground">
          No completed focus sessions yet.
        </p>
        <p className="mt-1 text-xs text-muted-foreground/60">
          Start a timer above to begin your first session.
        </p>
      </div>
    );
  }

  return buildFocusRuns(sessions, timerState).map((run) => (
    <FocusRunCard key={run.id} run={run} />
  ));
}

function SessionsPlaceholder({ error }: { error: string | null }) {
  if (error) {
    return (
      <div className="space-y-3 rounded-xl border border-destructive/25 bg-destructive/8 p-4">
        <p className="text-sm text-destructive">{error}</p>
        <Button
          onClick={() => void loadFocusSessions()}
          size="sm"
          variant="outline"
        >
          Retry
        </Button>
      </div>
    );
  }

  return (
    <div className="flex items-center gap-3 text-sm text-muted-foreground">
      <Spinner className="size-4 text-primary/70" />
      Loading recent focus sessions…
    </div>
  );
}

export function FocusSessionList({ todayDate }: { todayDate: string }) {
  const sessions = useFocusStore((store) => store.sessions);
  const error = useFocusStore((store) => store.sessionsError);

  return (
    <Card>
      <CardHeader className="gap-3">
        <CardTitle>Recent focus sessions</CardTitle>
        <TodaySummary
          sessions={(sessions ?? []).filter(
            ({ completedDate }) => completedDate === todayDate
          )}
        />
      </CardHeader>
      <CardContent className="space-y-3">
        {sessions ? (
          <FocusRuns sessions={sessions} />
        ) : (
          <SessionsPlaceholder error={error} />
        )}
      </CardContent>
    </Card>
  );
}

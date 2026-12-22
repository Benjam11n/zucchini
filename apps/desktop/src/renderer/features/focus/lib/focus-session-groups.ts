import type { FocusSession } from "@/shared/domain/focus-session";
import type { PersistedFocusTimerState } from "@/shared/domain/focus-timer";

const MS_PER_MINUTE = 60_000;

interface FocusRunSegment {
  durationMinutes: number;
  id: string;
  kind: "break" | "focus" | "partial" | "pause";
  startOffsetMinutes: number;
}

/** The sessions that belong to one run of the timer. */
export interface FocusRun {
  breakCount: number;
  completedCount: number;
  /** In start order. */
  entries: FocusSession[];
  focusSeconds: number;
  hasPartialEntry: boolean;
  id: string;
  pauseCount: number;
  segments: FocusRunSegment[];
  spanMinutes: number;
}

/** A break shows as soon as it starts, before the next session is saved. */
function getOpenBreakEndMs(
  { completedAt, timerSessionId }: FocusSession,
  timerState: PersistedFocusTimerState | undefined,
  now: number
): number {
  let breakEndMs = 0;

  if (timerState?.lastCompletedBreak?.timerSessionId === timerSessionId) {
    breakEndMs = Date.parse(timerState.lastCompletedBreak.completedAt);
  } else if (
    timerState?.status === "running" &&
    timerState.timerSessionId === timerSessionId
  ) {
    breakEndMs = timerState.startedAt ? Date.parse(timerState.startedAt) : now;
  }

  return Math.max(breakEndMs, Date.parse(completedAt));
}

function buildFocusRun(
  entries: FocusSession[],
  timerState: PersistedFocusTimerState | undefined,
  now: number
): FocusRun {
  const [firstEntry] = entries as [FocusSession, ...FocusSession[]];
  const runStartMs = Date.parse(firstEntry.startedAt);
  const segments: FocusRunSegment[] = [];
  let runEndMs = runStartMs;

  const addSegment = (
    kind: FocusRunSegment["kind"],
    startMs: number,
    endMs: number
  ) => {
    const durationMinutes = Math.round((endMs - startMs) / MS_PER_MINUTE);
    if (kind === "focus" || kind === "partial" || durationMinutes > 0) {
      segments.push({
        durationMinutes,
        id: `${kind}-${startMs}`,
        kind,
        startOffsetMinutes: (startMs - runStartMs) / MS_PER_MINUTE,
      });
    }
  };

  for (const [index, entry] of entries.entries()) {
    const startMs = Date.parse(entry.startedAt);
    const endMs = Date.parse(entry.completedAt);
    const focusEndMs = Math.min(startMs + entry.durationSeconds * 1000, endMs);
    const nextEntry = entries[index + 1];
    runEndMs = nextEntry
      ? Date.parse(nextEntry.startedAt)
      : getOpenBreakEndMs(entry, timerState, now);

    addSegment(
      entry.entryKind === "partial" ? "partial" : "focus",
      startMs,
      focusEndMs
    );
    addSegment("pause", focusEndMs, endMs);
    addSegment("break", endMs, runEndMs);
  }

  const countSegments = (kind: FocusRunSegment["kind"]) =>
    segments.filter((segment) => segment.kind === kind).length;

  return {
    breakCount: countSegments("break"),
    completedCount: countSegments("focus"),
    entries,
    focusSeconds: entries.reduce(
      (total, { durationSeconds }) => total + durationSeconds,
      0
    ),
    hasPartialEntry: countSegments("partial") > 0,
    id: firstEntry.timerSessionId,
    pauseCount: countSegments("pause"),
    segments,
    spanMinutes: Math.max(
      1,
      Math.ceil((runEndMs - runStartMs) / MS_PER_MINUTE)
    ),
  };
}

/** Newest run first. */
export function buildFocusRuns(
  sessions: FocusSession[],
  timerState?: PersistedFocusTimerState,
  now = Date.now()
): FocusRun[] {
  const sortedSessions = sessions.toSorted((left, right) =>
    left.startedAt.localeCompare(right.startedAt)
  );

  return [
    ...Map.groupBy(
      sortedSessions,
      ({ timerSessionId }) => timerSessionId
    ).values(),
  ]
    .map((entries) => buildFocusRun(entries, timerState, now))
    .toSorted((left, right) =>
      (right.entries.at(-1)?.completedAt ?? "").localeCompare(
        left.entries.at(-1)?.completedAt ?? ""
      )
    );
}

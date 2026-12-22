import { cn } from "@/renderer/shared/lib/class-names";
import type { PersistedFocusTimerState } from "@/shared/domain/focus-timer";
import type { PomodoroTimerSettings } from "@/shared/domain/settings";

const TONE_CLASS_NAMES = {
  focus: { active: "ring-2 ring-emerald-200/80", bar: "bg-emerald-400/90" },
  longBreak: { active: "ring-2 ring-orange-200/80", bar: "bg-orange-400/90" },
  shortBreak: { active: "ring-2 ring-amber-200/80", bar: "bg-amber-400/90" },
};

interface RoadmapSegment {
  key: string;
  label: string;
  seconds: number;
  tone: keyof typeof TONE_CLASS_NAMES;
}

const formatMinutes = (seconds: number) => `${Math.round(seconds / 60)}m`;

/** One full set: focus blocks with short breaks between, then a long break. */
function createSegments(settings: PomodoroTimerSettings): RoadmapSegment[] {
  const cycles = settings.focusCyclesBeforeLongBreak;

  return Array.from({ length: cycles }, (_, index): RoadmapSegment[] => [
    {
      key: `focus-${index + 1}`,
      label: `Focus ${index + 1}`,
      seconds: settings.focusDefaultDurationSeconds,
      tone: "focus",
    },
    index + 1 < cycles
      ? {
          key: `short-${index + 1}`,
          label: "Short break",
          seconds: settings.focusShortBreakSeconds,
          tone: "shortBreak",
        }
      : {
          key: "long",
          label: "Long break",
          seconds: settings.focusLongBreakSeconds,
          tone: "longBreak",
        },
  ]).flat();
}

function getActiveKey(
  { breakVariant, completedFocusCycles, phase }: PersistedFocusTimerState,
  cycles: number
): string {
  if (phase === "focus") {
    return `focus-${Math.min(completedFocusCycles + 1, cycles)}`;
  }
  return breakVariant === "long" ? "long" : `short-${completedFocusCycles}`;
}

export function PomodoroRoadmapCard({
  settings,
  timerState,
}: {
  settings: PomodoroTimerSettings;
  timerState: PersistedFocusTimerState;
}) {
  const segments = createSegments(settings);
  const activeKey = getActiveKey(
    timerState,
    settings.focusCyclesBeforeLongBreak
  );
  const getSecondsUntil = (segmentCount: number) =>
    segments
      .slice(0, segmentCount)
      .reduce((total, { seconds }) => total + seconds, 0);
  const totalSeconds = getSecondsUntil(segments.length);

  return (
    <div className="overflow-hidden rounded-xl border border-border/60 bg-background/40 p-2.5">
      <p className="mb-2 text-sm font-semibold">
        Total set: {formatMinutes(totalSeconds)}
      </p>

      <div className="flex h-5 overflow-hidden rounded-xl bg-muted/20">
        {segments.map(({ key, label, seconds, tone }) => (
          <div
            className={cn(
              "min-w-2",
              TONE_CLASS_NAMES[tone].bar,
              key === activeKey && TONE_CLASS_NAMES[tone].active
            )}
            key={key}
            style={{ width: `${(seconds / totalSeconds) * 100}%` }}
            title={`${label} · ${formatMinutes(seconds)}`}
          />
        ))}
      </div>

      <div className="mt-2 flex justify-between gap-2 text-[11px] text-muted-foreground">
        <span>0m</span>
        {segments.map(({ key }, index) => (
          <span key={key}>{formatMinutes(getSecondsUntil(index + 1))}</span>
        ))}
      </div>
    </div>
  );
}

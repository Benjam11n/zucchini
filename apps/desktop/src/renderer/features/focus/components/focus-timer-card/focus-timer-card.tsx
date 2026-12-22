import { Minus, Plus, Settings2 } from "lucide-react";

import { FocusTimerActions } from "@/renderer/features/focus/components/focus-timer-actions/focus-timer-actions";
import { PomodoroRoadmapCard } from "@/renderer/features/focus/components/pomodoro-roadmap-card/pomodoro-roadmap-card";
import { useFocusTimerNow } from "@/renderer/features/focus/hooks/use-focus-timer-now";
import { formatTimerLabel } from "@/renderer/features/focus/lib/focus-timer-state";
import {
  getFocusTimerPhaseBadge,
  getNextBreakVariant,
  isFinalMinute,
} from "@/renderer/features/focus/lib/focus-timer-view-model";
import { Badge } from "@/renderer/shared/components/ui/badge";
import { Button } from "@/renderer/shared/components/ui/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/renderer/shared/components/ui/card";
import { DurationInput } from "@/renderer/shared/components/ui/duration-input";
import { cn } from "@/renderer/shared/lib/class-names";
import { APP_CONFIG } from "@/shared/config/app-config";
import type { AppSettings } from "@/shared/domain/settings";

const TIMER_CLASS_NAME =
  "justify-center gap-1.5 text-center text-[clamp(4rem,12vw,7rem)] leading-none font-black tracking-[-0.04em] tabular-nums sm:gap-2.5";

interface FocusTimerCardProps {
  onOpenSettings: () => void;
  onSettingsChange: (settings: AppSettings) => void;
  settings: AppSettings;
}

export function FocusTimerCard({
  onOpenSettings,
  onSettingsChange,
  settings,
}: FocusTimerCardProps) {
  const timerState = useFocusTimerNow();
  const phaseBadge = getFocusTimerPhaseBadge(timerState);
  const {
    focusCyclesBeforeLongBreak: cycles,
    focusDefaultDurationSeconds,
    focusLongBreakSeconds,
    focusShortBreakSeconds,
  } = settings;
  const { max: maxCycles, min: minCycles } = APP_CONFIG.focus.cyclesRange;

  const changeCycles = (focusCyclesBeforeLongBreak: number) =>
    onSettingsChange({ ...settings, focusCyclesBeforeLongBreak });

  return (
    <Card className="overflow-hidden">
      <CardHeader className="flex flex-col gap-4 pb-0 md:flex-row md:items-start md:justify-between">
        <CardTitle>Focused work timer</CardTitle>
        <div className="flex items-center gap-2">
          <Button onClick={onOpenSettings} size="sm" variant="ghost">
            <Settings2 className="size-4" />
            Settings
          </Button>
          <Button
            className="border-white/10 bg-white/3 px-4"
            onClick={() => void window.desktop.showFocusWidget()}
            size="sm"
            variant="outline"
          >
            Show widget
          </Button>
          <Badge className="px-3 py-1" variant={phaseBadge.variant}>
            {phaseBadge.label}
          </Badge>
        </div>
      </CardHeader>

      <CardContent className="space-y-4 pt-2">
        <div className="mx-auto w-full max-w-2xl">
          {timerState.status === "idle" ? (
            <DurationInput
              className={TIMER_CLASS_NAME}
              inputClassName="w-[2.6ch] bg-transparent"
              label="Focus"
              onCommit={(seconds) =>
                onSettingsChange({
                  ...settings,
                  focusDefaultDurationSeconds: seconds,
                })
              }
              valueSeconds={focusDefaultDurationSeconds}
            />
          ) : (
            <p
              className={cn(
                TIMER_CLASS_NAME,
                isFinalMinute(timerState) && "text-amber-300"
              )}
            >
              {formatTimerLabel(timerState.remainingMs)}
            </p>
          )}

          <div className="mt-4">
            <PomodoroRoadmapCard settings={settings} timerState={timerState} />
          </div>

          <div className="mt-3 grid gap-2.5 md:grid-cols-2">
            <div className="rounded-xl border border-border/60 bg-background/60 px-3 py-2.5">
              <p className="ui-eyebrow text-[11px]">Quick breaks</p>
              <p className="mt-1.5 text-sm font-medium">
                {formatTimerLabel(focusShortBreakSeconds * 1000)} short ·{" "}
                {formatTimerLabel(focusLongBreakSeconds * 1000)} long
              </p>
              <p className="mt-1 text-xs text-muted-foreground">
                Next break: {getNextBreakVariant(timerState, cycles)}
              </p>
            </div>

            <div className="rounded-xl border border-border/60 bg-background/60 px-3 py-2.5">
              <p className="ui-eyebrow text-[11px]">Long break after</p>
              <div className="mt-1.5 flex items-center justify-between gap-2">
                <Button
                  aria-label="Decrease cycles before long break"
                  disabled={cycles <= minCycles}
                  onClick={() => changeCycles(cycles - 1)}
                  size="icon-sm"
                  variant="outline"
                >
                  <Minus className="size-4" />
                </Button>
                <p className="text-center text-sm font-medium">
                  {cycles} session{cycles === 1 ? "" : "s"}
                </p>
                <Button
                  aria-label="Increase cycles before long break"
                  disabled={cycles >= maxCycles}
                  onClick={() => changeCycles(cycles + 1)}
                  size="icon-sm"
                  variant="outline"
                >
                  <Plus className="size-4" />
                </Button>
              </div>
            </div>
          </div>
        </div>

        <FocusTimerActions settings={settings} timerState={timerState} />
      </CardContent>
    </Card>
  );
}

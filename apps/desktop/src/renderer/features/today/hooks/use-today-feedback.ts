import { createElement, useEffect, useEffectEvent, useRef } from "react";
import { toast } from "sonner";

import { MASCOTS } from "@/renderer/assets/mascots";
import { useTemporaryState } from "@/renderer/shared/hooks/use-temporary-state";
import { STORAGE_KEYS } from "@/renderer/shared/lib/storage";
import type { StreakState } from "@/shared/domain/streak";
import type { TodayState } from "@/shared/read-models/today-state";

const CELEBRATION_DURATION_MS = 2200;
const TOAST_DURATION_MS = 5000;

function showFeedback(mascot: string, title: string, message: string): void {
  toast(title, {
    classNames: { icon: "!size-12 !items-center !justify-center !mx-0" },
    description: message,
    duration: TOAST_DURATION_MS,
    icon: createElement("img", {
      alt: "",
      className: "size-12 shrink-0 rounded-xl object-contain",
      src: mascot,
    }),
  });

  if (document.visibilityState !== "visible" || !document.hasFocus()) {
    void window.desktop.showNotification(
      title,
      message,
      mascot.split("/").at(-1)
    );
  }
}

/** Tells the user what happened to their streak since the last visit. */
function useStreakChanges(streak: StreakState): void {
  const showChanges = useEffectEvent(() => {
    const savedStreak = localStorage.getItem(STORAGE_KEYS.lastStreak);
    if (!savedStreak) {
      return;
    }

    const lastStreak = JSON.parse(savedStreak) as StreakState;
    if (streak.currentStreak === 0 && lastStreak.currentStreak > 0) {
      showFeedback(
        MASCOTS.sad,
        "Streak Lost",
        "Your streak has been reset to 0."
      );
    } else if (streak.availableFreezes < lastStreak.availableFreezes) {
      showFeedback(
        MASCOTS.freeze,
        "Streak Saved",
        "A freeze was automatically used to maintain your streak."
      );
    }
  });

  useEffect(() => showChanges(), []);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.lastStreak, JSON.stringify(streak));
  }, [streak]);
}

/** Reacts to streaks and progress. Returns whether to show the celebration. */
export function useTodayFeedback(
  { date, streak }: Pick<TodayState, "date" | "streak">,
  completedCount: number,
  totalCount: number
): boolean {
  const [isCelebrating, setIsCelebrating] = useTemporaryState<boolean>(
    CELEBRATION_DURATION_MS
  );
  const lastProgress = useRef({ completedCount, date });

  useStreakChanges(streak);

  useEffect(() => {
    const last = lastProgress.current;
    lastProgress.current = { completedCount, date };

    const hasReached = (count: number) =>
      last.date === date &&
      completedCount >= count &&
      last.completedCount < count;

    if (totalCount > 0 && hasReached(totalCount)) {
      setIsCelebrating(true);
      showFeedback(
        MASCOTS.flame,
        "Streak Maintained!",
        "You completed all your daily habits."
      );
    } else if (totalCount > 1 && hasReached(Math.ceil(totalCount / 2))) {
      showFeedback(
        MASCOTS.determined,
        "Halfway there!",
        "You're doing great, keep it up."
      );
    }
  }, [completedCount, date, setIsCelebrating, totalCount]);

  return isCelebrating === true;
}

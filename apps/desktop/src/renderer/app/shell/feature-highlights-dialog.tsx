import { ChevronLeft, ChevronRight } from "lucide-react";
import { useState } from "react";
import type { ReactNode } from "react";

import { Button } from "@/renderer/shared/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/renderer/shared/components/ui/dialog";

const FEATURES = [
  {
    description: "Track each habit on its own, including individual streaks.",
    eyebrow: "Today",
    image: "feature-habits.webp",
    title: "Habit-level progress",
  },
  {
    description: "Earn freezes on 7-day and 30-day streak milestones.",
    eyebrow: "Streaks",
    image: "feature-streaks.webp",
    title: "Streak freezes",
  },
  {
    description:
      "Customize focus blocks, short breaks, long breaks, and cycles.",
    eyebrow: "Pomodoro",
    image: "feature-focus.webp",
    title: "Focus rhythm",
  },
  {
    description: "Set daily reminders, snooze timing, and wind-down defaults.",
    eyebrow: "Reminders",
    image: "feature-reminders.webp",
    title: "Gentle reminders",
  },
];

export function FeatureHighlightsDialog({ trigger }: { trigger: ReactNode }) {
  const [index, setIndex] = useState(0);
  const feature = FEATURES[index];

  if (!feature) {
    return null;
  }

  return (
    <Dialog>
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent className="w-[min(92vw,460px)] overflow-hidden">
        <DialogHeader>
          <DialogTitle>Feature highlights</DialogTitle>
          <DialogDescription className="sr-only">
            See how habit streaks, freeze awards, focus sessions, reminders, and
            wind-down settings work.
          </DialogDescription>
        </DialogHeader>

        <div className="grid gap-3 px-6 pb-6">
          <article className="overflow-hidden rounded-md border border-foreground/10 bg-card shadow-sm">
            <img
              alt=""
              className="aspect-square w-full border-b border-foreground/10 bg-muted object-cover"
              src={`${import.meta.env.BASE_URL}features/${feature.image}`}
            />
            <div className="grid gap-1 p-3.5">
              <p className="text-[0.65rem] font-semibold tracking-widest text-muted-foreground uppercase">
                {feature.eyebrow}
              </p>
              <h3 className="text-base font-semibold">{feature.title}</h3>
              <p className="text-sm text-muted-foreground">
                {feature.description}
              </p>
            </div>
          </article>

          <div className="flex items-center justify-between">
            <Button
              aria-label="Previous feature"
              disabled={index === 0}
              onClick={() => setIndex(index - 1)}
              size="icon-sm"
              variant="outline"
            >
              <ChevronLeft className="size-4" />
            </Button>
            <span className="text-xs text-muted-foreground tabular-nums">
              {index + 1} of {FEATURES.length}
            </span>
            <Button
              aria-label="Next feature"
              disabled={index === FEATURES.length - 1}
              onClick={() => setIndex(index + 1)}
              size="icon-sm"
              variant="outline"
            >
              <ChevronRight className="size-4" />
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

export type HistoryStatus =
  | "complete"
  | "empty"
  | "freeze"
  | "rest"
  | "sick"
  | "missed"
  | "rescheduled"
  | "in-progress";

export const HISTORY_STATUS_UI: Record<
  HistoryStatus,
  {
    badgeClassName: string;
    label: string;
  }
> = {
  complete: {
    badgeClassName:
      "border-primary/35 bg-primary/8 text-primary dark:border-primary/45 dark:bg-primary/14 dark:text-primary",
    label: "Completed",
  },
  empty: {
    badgeClassName:
      "border-border/60 bg-transparent text-muted-foreground/70 dark:text-muted-foreground/60",
    label: "No data",
  },
  freeze: {
    badgeClassName:
      "border-sky-500/35 bg-sky-500/8 text-sky-700 dark:border-sky-400/45 dark:bg-sky-400/14 dark:text-sky-300",
    label: "Freeze",
  },
  "in-progress": {
    badgeClassName:
      "border-orange-500/35 bg-orange-500/8 text-orange-600 dark:border-orange-500/45 dark:bg-orange-500/14 dark:text-orange-400",
    label: "In Progress",
  },
  missed: {
    badgeClassName:
      "border-border/70 bg-muted/55 text-foreground dark:border-border/80 dark:bg-muted/70 dark:text-foreground",
    label: "Missed",
  },
  rescheduled: {
    badgeClassName:
      "border-emerald-500/35 bg-emerald-500/8 text-emerald-700 dark:border-emerald-400/45 dark:bg-emerald-400/14 dark:text-emerald-300",
    label: "Moved",
  },
  rest: {
    badgeClassName:
      "border-sky-500/35 bg-sky-500/8 text-sky-700 dark:border-sky-400/45 dark:bg-sky-400/14 dark:text-sky-300",
    label: "Rest day",
  },
  sick: {
    badgeClassName:
      "border-amber-500/35 bg-amber-500/8 text-amber-700 dark:border-amber-400/45 dark:bg-amber-400/14 dark:text-amber-300",
    label: "Sick day",
  },
};

export function getHistoryStatusLabel(
  status: HistoryStatus,
  isToday?: boolean
): string {
  if (status === "in-progress" && isToday) {
    return "Today";
  }

  return HISTORY_STATUS_UI[status].label;
}

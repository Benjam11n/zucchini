import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/renderer/shared/components/ui/card";
import { Progress } from "@/renderer/shared/components/ui/progress";

interface HabitListCardProps {
  children: ReactNode;
  completedCount: number;
  description?: string;
  headerActions?: ReactNode;
  icon: LucideIcon;
  /** From 0 to 1. Defaults to the share of items that are complete. */
  progress?: number;
  title: string;
  totalCount: number;
}

export function HabitListCard({
  children,
  completedCount,
  description,
  headerActions,
  icon: Icon,
  title,
  totalCount,
  progress = completedCount / totalCount,
}: HabitListCardProps) {
  return (
    <Card>
      <CardHeader className="min-w-0 gap-2 pb-4">
        <div className="flex min-w-0 items-start justify-between gap-3">
          <div className="grid min-w-0 gap-1">
            <CardTitle className="flex min-w-0 items-center gap-2 text-base font-medium">
              <Icon className="size-5 shrink-0 text-primary" />
              <span className="truncate">{title}</span>
            </CardTitle>
            {description ? (
              <CardDescription>{description}</CardDescription>
            ) : null}
          </div>
          <div className="flex shrink-0 flex-col items-end gap-2">
            {headerActions}
            {totalCount > 0 ? (
              <span className="text-xs text-muted-foreground tabular-nums">
                {completedCount}/{totalCount}
              </span>
            ) : null}
          </div>
        </div>
        {totalCount > 0 ? (
          <Progress className="mt-1 h-1" value={Math.round(progress * 100)} />
        ) : null}
      </CardHeader>
      <CardContent className="grid gap-6 pt-1">{children}</CardContent>
    </Card>
  );
}

export function HabitListEmptyState({
  action,
  children,
}: {
  action?: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className="rounded-md border border-dashed border-border py-10 text-center">
      <p className="text-sm text-muted-foreground">{children}</p>
      {action ? <div className="mt-4">{action}</div> : null}
    </div>
  );
}

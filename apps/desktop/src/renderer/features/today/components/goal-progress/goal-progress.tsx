import { cn } from "@/renderer/shared/lib/class-names";

interface GoalProgressProps {
  color?: string;
  completed: number;
  target: number;
  unit?: string;
}

export function GoalProgress({
  color = "var(--primary)",
  completed,
  target,
  unit = "",
}: GoalProgressProps) {
  return (
    <div className="ml-auto flex shrink-0 items-center gap-2 tabular-nums">
      <div className="hidden h-1 w-12 overflow-hidden rounded-full bg-muted/40 md:block">
        <div
          className="h-full transition-all duration-500"
          style={{
            backgroundColor: color,
            width: `${Math.min((completed / target) * 100, 100)}%`,
          }}
        />
      </div>
      <span
        className={cn(
          "shrink-0 rounded-full px-2 py-0.5 text-[0.7rem] font-medium",
          completed >= target
            ? "bg-primary/10 text-primary"
            : "bg-muted text-muted-foreground"
        )}
      >
        {completed} / {target}
        {unit}
      </span>
    </div>
  );
}

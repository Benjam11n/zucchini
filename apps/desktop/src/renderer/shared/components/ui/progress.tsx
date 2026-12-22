import { Progress as ProgressPrimitive } from "radix-ui";

import { cn } from "@/renderer/shared/lib/class-names";

export function Progress({
  className,
  value,
}: {
  className?: string;
  /** From 0 to 100. */
  value: number;
}) {
  return (
    <ProgressPrimitive.Root
      className={cn(
        "relative flex h-1 w-full items-center overflow-x-hidden rounded-full bg-muted",
        className
      )}
      value={value}
    >
      <ProgressPrimitive.Indicator
        className="size-full flex-1 bg-primary transition-all"
        style={{ transform: `translateX(-${100 - value}%)` }}
      />
    </ProgressPrimitive.Root>
  );
}

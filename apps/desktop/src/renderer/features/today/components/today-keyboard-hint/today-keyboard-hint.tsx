import type { TodayKeyboardRow } from "@/renderer/features/today/hooks/use-today-keyboard";
import { Kbd, KbdGroup } from "@/renderer/shared/components/ui/kbd";

const HINTS = {
  checklist: [
    { keys: ["↑", "↓"], label: "move" },
    { keys: ["Space"], label: "complete" },
    { keys: ["N"], label: "next" },
  ],
  periodic: [
    { keys: ["↑", "↓"], label: "move" },
    { keys: ["→"], label: "add" },
    { keys: ["←"], label: "subtract" },
    { keys: ["N"], label: "next" },
  ],
};

export function TodayKeyboardHint({
  kind,
}: {
  kind: TodayKeyboardRow["kind"] | null;
}) {
  if (!kind) {
    return null;
  }

  return (
    <div className="pointer-events-none fixed right-5 bottom-5 z-40 hidden items-center gap-2 rounded-md border border-border/70 bg-popover/92 px-2.5 py-1.5 text-[0.68rem] leading-none text-muted-foreground shadow-sm backdrop-blur-sm duration-150 animate-in fade-in-0 motion-safe:slide-in-from-bottom-1.5 md:flex">
      {HINTS[kind].map(({ keys, label }) => (
        <span className="inline-flex items-center gap-1.5" key={label}>
          <KbdGroup>
            {keys.map((key) => (
              <Kbd
                className="h-4 min-w-4 bg-muted/80 px-1 text-[0.62rem]"
                key={key}
              >
                {key}
              </Kbd>
            ))}
          </KbdGroup>
          {label}
        </span>
      ))}
    </div>
  );
}

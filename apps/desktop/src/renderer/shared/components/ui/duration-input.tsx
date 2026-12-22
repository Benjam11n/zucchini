import { useState } from "react";

import { cn } from "@/renderer/shared/lib/class-names";

const MAX_SECONDS = 60 * 60;

interface DurationInputProps {
  className?: string;
  id?: string;
  inputClassName?: string;
  /** Names the inputs: "<label> minutes" and "<label> seconds". */
  label: string;
  onCommit: (valueSeconds: number) => void;
  valueSeconds: number;
}

function splitSeconds(totalSeconds: number) {
  return {
    minutes: String(Math.floor(totalSeconds / 60)).padStart(2, "0"),
    seconds: String(totalSeconds % 60).padStart(2, "0"),
  };
}

/** Edits a duration as MM:SS, and reports it when the focus leaves. */
export function DurationInput({
  className,
  id,
  inputClassName,
  label,
  onCommit,
  valueSeconds,
}: DurationInputProps) {
  const [draft, setDraft] = useState<ReturnType<typeof splitSeconds> | null>(
    null
  );
  const parts = draft ?? splitSeconds(valueSeconds);

  const commit = () => {
    setDraft(null);
    if (!parts.minutes || !parts.seconds) {
      return;
    }

    const nextSeconds = Math.min(
      MAX_SECONDS,
      Math.max(
        1,
        Number(parts.minutes) * 60 + Math.min(59, Number(parts.seconds))
      )
    );
    if (nextSeconds !== valueSeconds) {
      onCommit(nextSeconds);
    }
  };

  const renderInput = (part: "minutes" | "seconds") => (
    <input
      aria-label={`${label} ${part}`}
      className={cn("text-center tabular-nums outline-none", inputClassName)}
      id={part === "minutes" ? id : undefined}
      inputMode="numeric"
      onChange={(event) =>
        setDraft({
          ...parts,
          [part]: event.currentTarget.value.replaceAll(/\D/gu, "").slice(0, 2),
        })
      }
      onFocus={(event) => event.currentTarget.select()}
      onKeyDown={(event) => {
        if (event.key === "Enter") {
          event.currentTarget.blur();
        }
      }}
      value={parts[part]}
    />
  );

  return (
    <div
      className={cn("flex items-center gap-2", className)}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) {
          commit();
        }
      }}
    >
      {renderInput("minutes")}
      <span>:</span>
      {renderInput("seconds")}
    </div>
  );
}

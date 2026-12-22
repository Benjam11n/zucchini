import type { LucideIcon } from "lucide-react";
import { useState } from "react";

import { Button } from "@/renderer/shared/components/ui/button";

interface ConfirmIconButtonProps {
  /** What it does, such as "Archive Reading". */
  label: string;
  icon: LucideIcon;
  onConfirm: () => void;
}

/** Runs its action on the second click. */
export function ConfirmIconButton({
  icon: Icon,
  label,
  onConfirm,
}: ConfirmIconButtonProps) {
  const [isConfirming, setIsConfirming] = useState(false);

  return (
    <Button
      aria-label={isConfirming ? `Confirm: ${label}` : label}
      onBlur={() => setIsConfirming(false)}
      onClick={() => {
        setIsConfirming(!isConfirming);
        if (isConfirming) {
          onConfirm();
        }
      }}
      size={isConfirming ? "sm" : "icon-sm"}
      type="button"
      variant="destructive"
    >
      {isConfirming ? "Confirm" : <Icon className="size-3.5" />}
    </Button>
  );
}

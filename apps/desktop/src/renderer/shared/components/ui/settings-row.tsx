import type { ReactNode } from "react";

import { Label } from "@/renderer/shared/components/ui/label";

interface SettingsRowProps {
  children: ReactNode;
  description: string;
  error?: string | undefined;
  /** The id of the input, when the row holds a single one. */
  htmlFor?: string;
  label: string;
}

export function SettingsRow({
  children,
  description,
  error,
  htmlFor,
  label,
}: SettingsRowProps) {
  return (
    <div className="flex flex-wrap items-center gap-2.5 px-3 py-2 text-sm">
      <div className="grid flex-1 gap-1">
        {htmlFor ? (
          <Label className="text-sm font-medium" htmlFor={htmlFor}>
            {label}
          </Label>
        ) : (
          <p className="font-medium">{label}</p>
        )}
        <p className="text-muted-foreground">{description}</p>
      </div>
      <div className="flex items-center gap-2">{children}</div>
      {error ? (
        <p className="w-full text-xs text-destructive">{error}</p>
      ) : null}
    </div>
  );
}

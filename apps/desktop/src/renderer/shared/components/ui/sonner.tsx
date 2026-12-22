import type { CSSProperties } from "react";
import { Toaster as Sonner } from "sonner";

import type { ThemeMode } from "@/shared/domain/settings";

const TOASTER_STYLE = {
  "--border-radius": "var(--radius)",
  "--normal-bg": "var(--popover)",
  "--normal-border": "var(--border)",
  "--normal-text": "var(--popover-foreground)",
} as CSSProperties;

export function Toaster({ theme }: { theme: ThemeMode }) {
  return (
    <Sonner
      className="toaster group"
      position="bottom-left"
      toastOptions={{
        classNames: {
          actionButton:
            "rounded-md bg-primary text-primary-foreground hover:bg-primary/90",
          cancelButton:
            "rounded-md border border-border bg-card text-card-foreground hover:bg-accent",
          description: "!text-card-foreground/85",
          toast:
            "border border-border/80 bg-card text-card-foreground shadow-lg",
        },
      }}
      style={TOASTER_STYLE}
      theme={theme}
    />
  );
}

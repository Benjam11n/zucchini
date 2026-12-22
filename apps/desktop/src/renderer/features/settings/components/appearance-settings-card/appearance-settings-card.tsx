import { Monitor, MoonStar, Palette, SunMedium } from "lucide-react";

import { SettingsCardHeader } from "@/renderer/features/settings/components/settings-card-header/settings-card-header";
import type { SettingsCardProps } from "@/renderer/features/settings/settings.types";
import { Card, CardContent } from "@/renderer/shared/components/ui/card";
import { cn } from "@/renderer/shared/lib/class-names";

const THEME_OPTIONS = [
  { icon: SunMedium, label: "Light", value: "light" },
  { icon: MoonStar, label: "Dark", value: "dark" },
  { icon: Monitor, label: "System", value: "system" },
] as const;

export function AppearanceSettingsCard({
  onChange,
  settings,
}: Omit<SettingsCardProps, "fieldErrors">) {
  return (
    <Card>
      <SettingsCardHeader
        description="Choose how Zucchini looks on this device."
        icon={Palette}
        title="Appearance"
      />
      <CardContent className="flex gap-3">
        {THEME_OPTIONS.map((option) => {
          const isActive = settings.themeMode === option.value;
          const Icon = option.icon;

          return (
            <button
              key={option.value}
              type="button"
              aria-pressed={isActive}
              onClick={() => onChange({ ...settings, themeMode: option.value })}
              className={cn(
                "flex flex-1 flex-col items-center gap-2 rounded-xl border px-4 py-3 text-xs transition-all motion-safe:hover:-translate-y-0.5 motion-safe:active:scale-[0.985] focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/60",
                isActive
                  ? "border-primary bg-primary/8 text-foreground"
                  : "border-border/60 bg-background text-muted-foreground hover:border-border hover:text-foreground"
              )}
            >
              <Icon className="size-5 opacity-70" />
              {option.label}
            </button>
          );
        })}
      </CardContent>
    </Card>
  );
}

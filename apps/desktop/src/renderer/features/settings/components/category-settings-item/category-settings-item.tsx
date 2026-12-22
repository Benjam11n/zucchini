import { ChevronDown, RotateCcw } from "lucide-react";
import { useId, useState } from "react";
import type { ReactNode } from "react";

import { HABIT_CATEGORY_ICON_OPTIONS } from "@/renderer/shared/components/app/habit-category/lib/categories";
import { getReadableAccentColor } from "@/renderer/shared/components/app/habit-category/lib/presentation";
import { Button } from "@/renderer/shared/components/ui/button";
import { Input } from "@/renderer/shared/components/ui/input";
import { cn } from "@/renderer/shared/lib/class-names";
import type { HabitCategoryPreferences } from "@/shared/domain/settings";

const PRESET_COLORS = [
  "#FF2D55",
  "#FF3B30",
  "#FF9500",
  "#FFCC00",
  "#78C500",
  "#34C759",
  "#04C7DD",
  "#007AFF",
  "#5856D6",
  "#AF52DE",
  "#A2845E",
  "#8E8E93",
];

type CategoryPreference =
  HabitCategoryPreferences[keyof HabitCategoryPreferences];
type Panel = "color" | "icon";

interface CategorySettingsItemProps {
  defaultPreference: CategoryPreference;
  onChange: (preference: CategoryPreference) => void;
  preference: CategoryPreference;
}

export function CategorySettingsItem({
  defaultPreference,
  onChange,
  preference,
}: CategorySettingsItemProps) {
  const [openPanel, setOpenPanel] = useState<Panel | null>(null);
  const colorInputId = useId();
  const { color, icon, label } = preference;
  const { icon: Icon, label: iconLabel } = HABIT_CATEGORY_ICON_OPTIONS.find(
    ({ value }) => value === icon
  ) ?? { icon: ChevronDown, label: icon };
  const accentTextColor = getReadableAccentColor(color);

  const renderPanelButton = (panel: Panel, children: ReactNode) => (
    <Button
      aria-expanded={openPanel === panel}
      onClick={() => setOpenPanel(openPanel === panel ? null : panel)}
      type="button"
      variant="outline"
    >
      {children}
      <ChevronDown
        className={cn(
          "size-4 transition-transform",
          openPanel === panel && "rotate-180"
        )}
      />
    </Button>
  );

  return (
    <div className="grid gap-4 rounded-md border border-border/60 bg-muted/25 px-4 py-3">
      <div className="flex items-center gap-4">
        <label
          className="flex size-10 shrink-0 cursor-pointer items-center justify-center rounded-full border transition-transform focus-within:ring-3 focus-within:ring-ring/50 hover:scale-105"
          style={{
            backgroundColor: `${color}20`,
            borderColor: color,
            color: accentTextColor,
          }}
          title={`Change ${label} color`}
        >
          <Icon className="size-5" />
          <input
            aria-label={`${label} color`}
            className="sr-only"
            id={colorInputId}
            onChange={(event) =>
              onChange({
                ...preference,
                color: event.target.value.toUpperCase(),
              })
            }
            type="color"
            value={color}
          />
        </label>

        <div className="grid min-w-0 flex-1 gap-1.5">
          <Input
            aria-label="Category name"
            className="h-8 border-transparent bg-transparent px-0 text-base font-medium shadow-none focus-visible:border-border focus-visible:bg-background focus-visible:px-3 focus-visible:ring-0"
            maxLength={24}
            onChange={(event) =>
              onChange({ ...preference, label: event.target.value })
            }
            value={label}
          />
          <div className="flex flex-wrap gap-2">
            {renderPanelButton(
              "color",
              <>
                <span
                  className="size-4 rounded-full border border-foreground/30"
                  style={{ backgroundColor: color }}
                />
                {color}
              </>
            )}
            {renderPanelButton(
              "icon",
              <>
                <Icon className="size-4" style={{ color: accentTextColor }} />
                {iconLabel}
              </>
            )}
          </div>
        </div>

        <Button
          aria-label={`Reset ${label} to defaults`}
          className="text-muted-foreground"
          onClick={() => onChange(defaultPreference)}
          size="icon-sm"
          type="button"
          variant="ghost"
        >
          <RotateCcw className="size-4" />
        </Button>
      </div>

      {openPanel === "color" ? (
        <div className="flex flex-wrap gap-2 rounded-md border border-border/60 bg-background/70 p-3">
          {PRESET_COLORS.map((presetColor) => (
            <button
              aria-label={`Set ${label} color to ${presetColor}`}
              className={cn(
                "size-8 rounded-full border-2 transition-transform hover:scale-110",
                presetColor === color
                  ? "scale-110 border-foreground shadow-sm"
                  : "border-transparent"
              )}
              key={presetColor}
              onClick={() => onChange({ ...preference, color: presetColor })}
              style={{ backgroundColor: presetColor }}
              type="button"
            />
          ))}
          <label
            className="flex size-8 cursor-pointer items-center justify-center rounded-full border-2 border-dashed border-muted-foreground/50 text-sm text-muted-foreground transition-colors hover:border-foreground hover:text-foreground"
            htmlFor={colorInputId}
            title="Custom color"
          >
            +
          </label>
        </div>
      ) : null}

      {openPanel === "icon" ? (
        <div className="flex flex-wrap gap-1.5 rounded-md border border-border/60 bg-background/70 p-3">
          {HABIT_CATEGORY_ICON_OPTIONS.map((option) => (
            <button
              aria-label={`Use ${option.label} icon for ${label}`}
              className={cn(
                "flex size-9 items-center justify-center rounded-md border transition-colors",
                option.value !== icon &&
                  "border-border/60 text-muted-foreground hover:border-border hover:text-foreground"
              )}
              key={option.value}
              onClick={() => onChange({ ...preference, icon: option.value })}
              style={
                option.value === icon
                  ? {
                      backgroundColor: `${color}18`,
                      borderColor: color,
                      color: accentTextColor,
                    }
                  : undefined
              }
              type="button"
            >
              <option.icon className="size-5" />
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}

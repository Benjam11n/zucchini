import type { LucideIcon } from "lucide-react";

import { HABIT_CATEGORY_ICONS } from "@/renderer/shared/components/app/habit-category/lib/categories";
import type { HabitCategory } from "@/shared/domain/habit";
import type { HabitCategoryPreferences } from "@/shared/domain/settings";

function getColorChannels(color: string) {
  const [red = 0, green = 0, blue = 0] = [1, 3, 5].map((start) =>
    Number.parseInt(color.slice(start, start + 2), 16)
  );

  return {
    channels: [red, green, blue],
    luminance: (red * 299 + green * 587 + blue * 114) / 1000,
  };
}

/** Darkens light colors, which are hard to read as text. */
export function getReadableAccentColor(color: string): string {
  const { channels, luminance } = getColorChannels(color);
  if (luminance < 145) {
    return color;
  }

  const darkened = channels.map((channel) =>
    Math.round(channel * 0.45)
      .toString(16)
      .padStart(2, "0")
  );
  return `#${darkened.join("")}`.toUpperCase();
}

export function getHabitCategoryPresentation(
  category: HabitCategory,
  preferences: HabitCategoryPreferences
): {
  accentTextColor: string;
  color: string;
  icon: LucideIcon;
  label: string;
  selectedTextColor: string;
} {
  const { color, icon, label } = preferences[category];

  return {
    accentTextColor: getReadableAccentColor(color),
    color,
    icon: HABIT_CATEGORY_ICONS[icon],
    label,
    selectedTextColor:
      getColorChannels(color).luminance >= 160 ? "#102000" : "#FFFFFF",
  };
}

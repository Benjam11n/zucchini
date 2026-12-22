import { RotateCcw, Tags } from "lucide-react";

import { CategorySettingsItem } from "@/renderer/features/settings/components/category-settings-item/category-settings-item";
import { SettingsCardHeader } from "@/renderer/features/settings/components/settings-card-header/settings-card-header";
import type { SettingsCardProps } from "@/renderer/features/settings/settings.types";
import { HabitActivityRingGlyph } from "@/renderer/shared/components/app/activity-ring/habit-activity-ring-glyph/habit-activity-ring-glyph";
import { Button } from "@/renderer/shared/components/ui/button";
import { Card, CardContent } from "@/renderer/shared/components/ui/card";
import { HABIT_CATEGORY_SLOTS } from "@/shared/domain/habit";
import { createDefaultHabitCategoryPreferences } from "@/shared/domain/settings";

const DEFAULT_PREFERENCES = createDefaultHabitCategoryPreferences();
const PREVIEW_PROGRESS = HABIT_CATEGORY_SLOTS.map(({ value }) => ({
  category: value,
  completed: 3,
  progress: 75,
  total: 4,
}));

export function CategorySettingsCard({
  fieldErrors,
  onChange,
  settings,
}: SettingsCardProps) {
  const { categoryPreferences } = settings;

  return (
    <Card>
      <SettingsCardHeader
        action={
          <Button
            onClick={() =>
              onChange({
                ...settings,
                categoryPreferences: DEFAULT_PREFERENCES,
              })
            }
            size="sm"
            type="button"
            variant="ghost"
          >
            <RotateCcw className="size-4" />
            Reset to defaults
          </Button>
        }
        description="Rename categories and update their icons and colors."
        icon={Tags}
        title="Categories"
      />
      <CardContent className="flex flex-col items-center gap-6 md:flex-row">
        <HabitActivityRingGlyph
          categoryPreferences={categoryPreferences}
          categoryProgress={PREVIEW_PROGRESS}
          size={160}
        />
        <div className="grid w-full flex-1 gap-4">
          {HABIT_CATEGORY_SLOTS.map(({ value }) => (
            <CategorySettingsItem
              defaultPreference={DEFAULT_PREFERENCES[value]}
              key={value}
              onChange={(preference) =>
                onChange({
                  ...settings,
                  categoryPreferences: {
                    ...categoryPreferences,
                    [value]: preference,
                  },
                })
              }
              preference={categoryPreferences[value]}
            />
          ))}
          {fieldErrors.categoryPreferences ? (
            <p className="text-sm text-destructive">
              {fieldErrors.categoryPreferences}
            </p>
          ) : null}
        </div>
      </CardContent>
    </Card>
  );
}

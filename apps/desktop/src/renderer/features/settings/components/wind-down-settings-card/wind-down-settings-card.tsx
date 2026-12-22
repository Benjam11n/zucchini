import { MoonStar } from "lucide-react";

import { SettingsCardHeader } from "@/renderer/features/settings/components/settings-card-header/settings-card-header";
import type { SettingsCardProps } from "@/renderer/features/settings/settings.types";
import { Button } from "@/renderer/shared/components/ui/button";
import { Card, CardContent } from "@/renderer/shared/components/ui/card";
import { Input } from "@/renderer/shared/components/ui/input";
import { SettingsRow } from "@/renderer/shared/components/ui/settings-row";

export function WindDownSettingsCard({
  fieldErrors,
  onChange,
  onOpenWindDown,
  settings,
}: SettingsCardProps & { onOpenWindDown: () => void }) {
  return (
    <Card>
      <SettingsCardHeader
        action={
          <Button
            onClick={onOpenWindDown}
            size="sm"
            type="button"
            variant="outline"
          >
            Open Wind Down
          </Button>
        }
        description="Evening routine"
        icon={MoonStar}
        title="Wind Down"
      />
      <CardContent>
        <SettingsRow
          description="Zucchini reminds you automatically when wind down actions exist."
          error={fieldErrors.windDownTime}
          htmlFor="wind-down-time"
          label="Reminder time"
        >
          <Input
            aria-invalid={Boolean(fieldErrors.windDownTime)}
            id="wind-down-time"
            onChange={(event) =>
              onChange({ ...settings, windDownTime: event.currentTarget.value })
            }
            type="time"
            value={settings.windDownTime}
          />
        </SettingsRow>
      </CardContent>
    </Card>
  );
}

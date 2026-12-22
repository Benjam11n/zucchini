import { Download, RefreshCw, Rocket } from "lucide-react";

import { SettingsCardHeader } from "@/renderer/features/settings/components/settings-card-header/settings-card-header";
import { Button } from "@/renderer/shared/components/ui/button";
import { Card, CardContent } from "@/renderer/shared/components/ui/card";
import { SettingsRow } from "@/renderer/shared/components/ui/settings-row";
import { Spinner } from "@/renderer/shared/components/ui/spinner";
import { useAppUpdaterState } from "@/renderer/shared/hooks/use-app-updater-state";
import { STORAGE_KEYS } from "@/renderer/shared/lib/storage";
import type { AppUpdateState } from "@/shared/contracts/app-updater";

function getActionLabel({ availableVersion, status }: AppUpdateState): string {
  switch (status) {
    case "available": {
      return "Download update";
    }
    case "checking": {
      return "Checking for updates";
    }
    case "downloaded": {
      return "Restart to update";
    }
    case "downloading": {
      return "Downloading update";
    }
    default: {
      return availableVersion ? "Retry update" : "Check for updates";
    }
  }
}

function getStatusCopy({
  availableVersion,
  currentVersion,
  errorMessage,
  progressPercent,
  status,
}: AppUpdateState): string {
  if (errorMessage) {
    return errorMessage;
  }

  switch (status) {
    case "available": {
      return `Version ${availableVersion} is available.`;
    }
    case "checking": {
      return "Looking for a newer version.";
    }
    case "downloaded": {
      return `Version ${availableVersion} is ready to install.`;
    }
    case "downloading": {
      return `${progressPercent ?? 0}% downloaded for version ${availableVersion}.`;
    }
    case "error": {
      return "The last update attempt failed.";
    }
    default: {
      return `Current version ${currentVersion}.`;
    }
  }
}

const ACTION_ICONS: Partial<Record<AppUpdateState["status"], typeof Download>> =
  { available: Download, downloaded: Rocket };

export function UpdateSettingsCard() {
  const { error, isBusy, runNextStep, state } = useAppUpdaterState();

  if (!state || state.status === "unavailable") {
    return null;
  }

  const ActionIcon = ACTION_ICONS[state.status] ?? RefreshCw;

  return (
    <Card>
      <SettingsCardHeader
        description="Check for new desktop releases and install them."
        icon={RefreshCw}
        title="App updates"
      />
      <CardContent>
        <SettingsRow
          description={error ?? getStatusCopy(state)}
          label="Update status"
        >
          <Button
            className="min-w-40"
            disabled={isBusy}
            onClick={() => {
              localStorage.removeItem(STORAGE_KEYS.dismissedUpdate);
              void runNextStep();
            }}
            size="sm"
            variant="outline"
          >
            {isBusy ? (
              <Spinner className="size-4" />
            ) : (
              <ActionIcon className="size-4" />
            )}
            {getActionLabel(state)}
          </Button>
        </SettingsRow>
      </CardContent>
    </Card>
  );
}

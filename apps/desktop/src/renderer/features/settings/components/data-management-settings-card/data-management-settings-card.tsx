import {
  AlertTriangle,
  Download,
  FileSpreadsheet,
  FolderOpen,
  HardDriveDownload,
  RotateCcw,
  Trash2,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { useState } from "react";

import { RestoreBackupDialog } from "@/renderer/features/settings/components/restore-backup-dialog/restore-backup-dialog";
import { SettingsCardHeader } from "@/renderer/features/settings/components/settings-card-header/settings-card-header";
import { getPathLabel } from "@/renderer/features/settings/lib/data-management-format";
import type { SettingsCardProps } from "@/renderer/features/settings/settings.types";
import { Button } from "@/renderer/shared/components/ui/button";
import { Card, CardContent } from "@/renderer/shared/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/renderer/shared/components/ui/dialog";
import { SettingsRow } from "@/renderer/shared/components/ui/settings-row";
import { getErrorMessage } from "@/renderer/shared/lib/error-message";
import { clearZucchiniStorage } from "@/renderer/shared/lib/storage";
import type { BackupRestorePreview } from "@/shared/contracts/api/desktop-api";
import type { AutoBackupCadence } from "@/shared/domain/settings";

interface DataAction {
  description: string;
  icon: LucideIcon;
  label: string;
  /** Returns what to tell the user, if anything. */
  run: () => Promise<string | null>;
}

const getOpenedMessage = (path: string) =>
  `Opened ${getPathLabel(path)} in your file manager.`;

export function DataManagementSettingsCard({
  onChange,
  settings,
}: Omit<SettingsCardProps, "fieldErrors">) {
  const [isRunning, setIsRunning] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isClearDialogOpen, setIsClearDialogOpen] = useState(false);
  const [restorePreview, setRestorePreview] =
    useState<BackupRestorePreview | null>(null);

  const runAction = async (run: DataAction["run"]) => {
    setIsRunning(true);
    setError(null);
    setMessage(null);

    try {
      setMessage(await run());
    } catch (actionError) {
      setError(getErrorMessage(actionError));
    } finally {
      setIsRunning(false);
    }
  };

  const actions: DataAction[] = [
    {
      description: "Reveal the auto backup folder.",
      icon: FolderOpen,
      label: "Open backup folder",
      run: async () =>
        getOpenedMessage(await window.desktop.openAutoBackupFolder()),
    },
    {
      description:
        "Reveal the local folder that stores your database and app state.",
      icon: FolderOpen,
      label: "Open folder",
      run: async () => getOpenedMessage(await window.desktop.openDataFolder()),
    },
    {
      description:
        "Save a copy of your current `zucchini.db` to a location you choose.",
      icon: Download,
      label: "Export backup",
      run: async () => {
        const path = await window.desktop.exportBackup();
        return path && `Backup exported as ${getPathLabel(path)}.`;
      },
    },
    {
      description: "Save readable CSV files for every Zucchini data table.",
      icon: FileSpreadsheet,
      label: "Export CSV",
      run: async () => {
        const path = await window.desktop.exportCsvData();
        return path && `CSV export saved in ${getPathLabel(path)}.`;
      },
    },
    {
      description: "Preview and restore the latest scheduled backup.",
      icon: RotateCcw,
      label: "Restore latest",
      run: async () => {
        const preview =
          await window.desktop.getLatestAutoBackupRestorePreview();
        setRestorePreview(preview);
        return preview ? null : "No auto backup yet.";
      },
    },
    {
      description: "Choose any Zucchini backup file, preview it, then restore.",
      icon: RotateCcw,
      label: "Choose backup",
      run: async () => {
        setRestorePreview(await window.desktop.chooseBackupForRestore());
        return null;
      },
    },
  ];

  return (
    <>
      <Card>
        <SettingsCardHeader
          description="Open local app data or move your data with backups."
          icon={HardDriveDownload}
          title="Backups & data"
        />
        <CardContent className="grid gap-1">
          <SettingsRow
            description="When enabled, save scheduled backup files in your local Zucchini data folder."
            htmlFor="auto-backup-cadence"
            label="Auto backups"
          >
            <select
              className="h-8 rounded-lg border border-input bg-transparent px-2.5 py-1 text-sm outline-none transition-colors focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 dark:bg-input/30"
              id="auto-backup-cadence"
              onChange={(event) =>
                onChange({
                  ...settings,
                  autoBackupCadence: event.currentTarget
                    .value as AutoBackupCadence,
                })
              }
              value={settings.autoBackupCadence}
            >
              <option value="off">Off</option>
              <option value="daily">Daily</option>
              <option value="weekly">Weekly</option>
            </select>
          </SettingsRow>

          {actions.map(({ description, icon: Icon, label, run }) => (
            <SettingsRow description={description} key={label} label={label}>
              <Button
                disabled={isRunning}
                onClick={() => void runAction(run)}
                size="sm"
                variant="outline"
              >
                <Icon className="size-4" />
                {label}
              </Button>
            </SettingsRow>
          ))}

          <SettingsRow
            description="Delete this device's local Zucchini data and restart with a fresh database."
            label="Clear data"
          >
            <Button
              disabled={isRunning}
              onClick={() => setIsClearDialogOpen(true)}
              size="sm"
              variant="destructive"
            >
              <Trash2 className="size-4" />
              Clear data
            </Button>
          </SettingsRow>

          {error ? (
            <p className="rounded-xl border border-destructive/25 bg-destructive/8 px-4 py-3 text-sm text-destructive">
              {error}
            </p>
          ) : null}
          {message ? (
            <p className="rounded-xl border border-border/60 bg-muted/25 px-4 py-3 text-sm text-muted-foreground">
              {message}
            </p>
          ) : null}
        </CardContent>
      </Card>

      <RestoreBackupDialog
        onClose={() => setRestorePreview(null)}
        onRestore={({ restoreId }) => {
          setRestorePreview(null);
          void runAction(async () =>
            (await window.desktop.restoreBackup(restoreId))
              ? "Restarting Zucchini with your backup."
              : null
          );
        }}
        preview={restorePreview}
      />

      <Dialog onOpenChange={setIsClearDialogOpen} open={isClearDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Clear local data</DialogTitle>
            <DialogDescription>
              Delete all local Zucchini data on this device and restart with a
              clean database.
            </DialogDescription>
          </DialogHeader>
          <div
            className="m-6 flex items-start gap-3 rounded-xl border border-destructive/25 bg-destructive/8 p-4 text-sm text-destructive"
            role="alert"
          >
            <AlertTriangle className="mt-0.5 size-4 shrink-0" />
            <div className="space-y-1">
              <p className="font-medium">
                This permanently deletes local data.
              </p>
              <p className="leading-snug text-destructive/85">
                Your habits, history, focus sessions, and settings on this
                device will be removed. Export a backup first if you may need
                them later.
              </p>
            </div>
          </div>
          <DialogFooter>
            <Button
              onClick={() => setIsClearDialogOpen(false)}
              variant="outline"
            >
              Cancel
            </Button>
            <Button
              onClick={() => {
                setIsClearDialogOpen(false);
                void runAction(async () => {
                  clearZucchiniStorage();
                  return (await window.desktop.clearData())
                    ? "Restarting Zucchini with a fresh local database."
                    : null;
                });
              }}
              variant="destructive"
            >
              Clear data and restart
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}

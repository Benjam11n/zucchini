import { Menu, Tray, nativeImage } from "electron";

import { getRuntimeIconPath } from "@/main/app/runtime-icon";
import type { AppSettings } from "@/shared/domain/settings";

export function createAppTray({
  onOpen,
  onOpenWidget,
  onQuit,
  onSnooze,
}: {
  onOpen: () => void;
  onOpenWidget: () => void;
  onQuit: () => void;
  onSnooze: (settings: AppSettings) => void;
}) {
  let tray: Tray | null = null;

  function createTray(): Tray {
    const icon = nativeImage
      .createFromPath(getRuntimeIconPath())
      .resize({ height: 18, width: 18 });
    const newTray = new Tray(icon);
    newTray.setToolTip("Zucchini");
    newTray.on("click", onOpen);
    return newTray;
  }

  function destroy(): void {
    tray?.destroy();
    tray = null;
  }

  return {
    applySettings(settings: AppSettings): void {
      if (!settings.minimizeToTray) {
        destroy();
        return;
      }

      tray ??= createTray();
      tray.setContextMenu(
        Menu.buildFromTemplate([
          { click: onOpen, label: "Open Zucchini" },
          { click: onOpenWidget, label: "Show Focus Widget" },
          { type: "separator" },
          {
            click: () => onSnooze(settings),
            enabled: settings.reminderEnabled,
            label: `Snooze reminders for ${settings.reminderSnoozeMinutes} min`,
          },
          { click: onQuit, label: "Quit" },
        ])
      );
    },
    destroy,
  };
}

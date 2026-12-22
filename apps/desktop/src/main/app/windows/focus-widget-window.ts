import type { BrowserWindow } from "electron";

import { createAppWindow } from "./app-window";
import type { AppWindowLifecycle } from "./app-window";
import { getDefaultFocusWidgetBounds } from "./focus-widget-bounds";

export function createFocusWidgetWindow(
  lifecycle: AppWindowLifecycle
): BrowserWindow {
  const bounds = getDefaultFocusWidgetBounds();
  const window = createAppWindow(
    {
      ...bounds,
      alwaysOnTop: true,
      backgroundColor: "#00000000",
      frame: false,
      fullscreenable: false,
      hiddenInMissionControl: true,
      maximizable: false,
      minHeight: bounds.height,
      minWidth: bounds.width,
      minimizable: false,
      resizable: false,
      show: false,
      skipTaskbar: true,
      title: "Zucchini Focus Widget",
      transparent: true,
    },
    lifecycle,
    "?view=widget"
  );

  window.setAlwaysOnTop(true, "floating");
  window.once("ready-to-show", () => window.showInactive());
  return window;
}

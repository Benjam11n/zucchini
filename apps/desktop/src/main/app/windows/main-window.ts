import type { BrowserWindow } from "electron";

import { getWindowBackgroundColor } from "@/main/app/window-theme";

import { createAppWindow } from "./app-window";
import type { AppWindowLifecycle } from "./app-window";

export function createMainWindow(lifecycle: AppWindowLifecycle): BrowserWindow {
  // Dev restarts should not steal focus from the editor.
  const shouldShowInactive =
    process.env["ZUCCHINI_ELECTRON_RESTART"] === "true" &&
    process.platform === "darwin";
  const window = createAppWindow(
    {
      backgroundColor: getWindowBackgroundColor(),
      height: 820,
      minHeight: 760,
      minWidth: 720,
      show: !shouldShowInactive,
      title: "Zucchini",
      width: 1080,
    },
    lifecycle
  );

  if (shouldShowInactive) {
    window.once("ready-to-show", () => window.showInactive());
  }
  return window;
}

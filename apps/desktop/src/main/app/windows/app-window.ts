import path from "node:path";

import { BrowserWindow, app } from "electron";
import type { BrowserWindowConstructorOptions } from "electron";

import { getRuntimeIconPath } from "@/main/app/runtime-icon";

import { getProductionAppUrl, loadWindowContent } from "./window-content";
import { configureWindowSecurity } from "./window-security";

export interface AppWindowLifecycle {
  onClosed: () => void;
  shouldHideOnClose: () => boolean;
}

export function createAppWindow(
  options: BrowserWindowConstructorOptions,
  { onClosed, shouldHideOnClose }: AppWindowLifecycle,
  search = ""
): BrowserWindow {
  const window = new BrowserWindow({
    ...options,
    ...(process.platform === "darwin" ? {} : { icon: getRuntimeIconPath() }),
    webPreferences: {
      contextIsolation: true,
      navigateOnDragDrop: false,
      nodeIntegration: false,
      preload: path.join(__dirname, "preload.js"),
      sandbox: true,
      webSecurity: true,
    },
  });
  configureWindowSecurity(window, {
    appIsPackaged: app.isPackaged,
    productionAppUrl: getProductionAppUrl(search),
  });

  window.on("close", (event) => {
    if (shouldHideOnClose()) {
      event.preventDefault();
      window.hide();
    }
  });
  window.on("closed", onClosed);

  void loadWindowContent({ appIsPackaged: app.isPackaged, search, window });
  return window;
}

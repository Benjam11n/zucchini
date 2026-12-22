import type { BrowserWindow } from "electron";

import { getTrustedDevServerUrl } from "./window-content";

interface WindowSecurityOptions {
  appIsPackaged: boolean;
  productionAppUrl: string;
}

function isTrustedAppUrl(
  url: string,
  { appIsPackaged, productionAppUrl }: WindowSecurityOptions
): boolean {
  const candidate = URL.parse(url);
  if (!candidate) {
    return false;
  }

  const devServerUrl = getTrustedDevServerUrl({ appIsPackaged });
  if (devServerUrl) {
    return candidate.origin === devServerUrl.origin;
  }

  candidate.hash = "";
  return candidate.toString() === productionAppUrl;
}

export function configureWindowSecurity(
  window: BrowserWindow,
  options: WindowSecurityOptions
): void {
  window.webContents.setWindowOpenHandler(() => ({ action: "deny" }));

  window.webContents.on("will-navigate", (event, url) => {
    if (!isTrustedAppUrl(url, options)) {
      event.preventDefault();
    }
  });
}

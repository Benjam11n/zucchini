import path from "node:path";
import { pathToFileURL } from "node:url";

import type { BrowserWindow } from "electron";

const LOOPBACK_HOSTS = new Set(["127.0.0.1", "::1", "localhost"]);

/** Only a plain loopback server may replace the packaged app content. */
export function getTrustedDevServerUrl({
  appIsPackaged,
  devServerUrl = process.env["VITE_DEV_SERVER_URL"],
}: {
  appIsPackaged: boolean;
  devServerUrl?: string;
}): URL | null {
  const url = appIsPackaged || !devServerUrl ? null : URL.parse(devServerUrl);
  if (
    url?.protocol !== "http:" ||
    !url.port ||
    !LOOPBACK_HOSTS.has(url.hostname)
  ) {
    return null;
  }

  url.hash = "";
  url.search = "";
  return url;
}

export function getProductionAppUrl(search = ""): string {
  const appUrl = pathToFileURL(path.join(__dirname, "../dist/index.html"));
  appUrl.search = search;
  return appUrl.toString();
}

export function getWindowContentUrl({
  appIsPackaged,
  search = "",
}: {
  appIsPackaged: boolean;
  search?: string;
}): string {
  const devServerUrl = getTrustedDevServerUrl({ appIsPackaged });
  if (!devServerUrl) {
    return getProductionAppUrl(search);
  }

  devServerUrl.search = search;
  return devServerUrl.toString();
}

export async function loadWindowContent({
  appIsPackaged,
  search,
  window,
}: {
  appIsPackaged: boolean;
  search: string;
  window: BrowserWindow;
}): Promise<void> {
  const url = getWindowContentUrl({ appIsPackaged, search });
  try {
    await window.loadURL(url);
  } catch (error) {
    console.error(`Failed to load ${url}.`, error);
  }
}

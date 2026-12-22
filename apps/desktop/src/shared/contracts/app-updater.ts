export const APP_UPDATER_CHANNELS = {
  checkForUpdates: "app-updater:check",
  downloadUpdate: "app-updater:download",
  getState: "app-updater:getState",
  installUpdate: "app-updater:install",
  stateChanged: "app-updater:stateChanged",
} as const;

type AppUpdateStatus =
  | "idle"
  | "checking"
  | "available"
  | "downloading"
  | "downloaded"
  | "error"
  | "unavailable";

export interface AppUpdateState {
  availableVersion: string | null;
  currentVersion: string;
  errorMessage: string | null;
  progressPercent: number | null;
  status: AppUpdateStatus;
}

export interface AppUpdaterApi {
  checkForUpdates: () => Promise<void>;
  downloadUpdate: () => Promise<void>;
  getState: () => Promise<AppUpdateState>;
  installUpdate: () => Promise<void>;
  onStateChange: (listener: (state: AppUpdateState) => void) => () => void;
}

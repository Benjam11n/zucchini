import {
  registerAppUpdater,
  resolveAppUpdateSupportMode,
} from "@/main/app/updater";
import { APP_UPDATER_CHANNELS } from "@/shared/contracts/app-updater";
import type { AppUpdateState } from "@/shared/contracts/app-updater";
import type { AppIpcResponse } from "@/shared/contracts/ipc/app-errors";

interface AppUpdaterEventMap {
  "download-progress": [{ percent: number }];
  error: [Error];
  "update-available": [{ version: string }];
  "update-downloaded": [{ version: string }];
  "update-not-available": [];
}

class FakeAutoUpdater {
  autoDownload = true;
  autoInstallOnAppQuit = true;
  allowPrerelease = false;
  forceDevUpdateConfig = false;
  downloadUpdate = vi.fn(async () => {});
  checkForUpdates = vi.fn(async () => {});
  quitAndInstall = vi.fn();

  private readonly listeners = new Map<
    keyof AppUpdaterEventMap,
    ((...args: AppUpdaterEventMap[keyof AppUpdaterEventMap]) => void)[]
  >();

  on<TEvent extends keyof AppUpdaterEventMap>(
    event: TEvent,
    listener: (...args: AppUpdaterEventMap[TEvent]) => void
  ): void {
    const nextListeners = this.listeners.get(event) ?? [];
    nextListeners.push(
      listener as (
        ...args: AppUpdaterEventMap[keyof AppUpdaterEventMap]
      ) => void
    );
    this.listeners.set(event, nextListeners);
  }

  emit<TEvent extends keyof AppUpdaterEventMap>(
    event: TEvent,
    ...args: AppUpdaterEventMap[TEvent]
  ): void {
    for (const listener of this.listeners.get(event) ?? []) {
      listener(...args);
    }
  }
}

describe("registerAppUpdater()", () => {
  function createHarness({
    currentVersion = "0.1.0",
    supportMode = "production",
  }: {
    currentVersion?: string;
    supportMode?: ReturnType<typeof resolveAppUpdateSupportMode>;
  } = {}) {
    const updater = new FakeAutoUpdater();
    const handlers = new Map<string, () => Promise<AppIpcResponse<unknown>>>();
    const broadcastState = vi.fn<(state: AppUpdateState) => void>();
    const markQuitting = vi.fn();

    registerAppUpdater({
      broadcastState,
      currentVersion,
      ipcMain: {
        handle: (channel, handler) => {
          handlers.set(channel, handler as never);
        },
      },
      log: { error: vi.fn(), info: vi.fn(), warn: vi.fn() },
      markQuitting,
      supportMode,
      updater: updater as never,
    });

    return { broadcastState, handlers, markQuitting, updater };
  }

  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("registers manual download and install handlers", async () => {
    const { handlers, markQuitting, updater } = createHarness();

    updater.emit("update-available", {
      version: "0.2.0",
    });

    await handlers.get(APP_UPDATER_CHANNELS.downloadUpdate)?.();

    expect(updater.downloadUpdate.mock.calls).toHaveLength(1);

    updater.emit("update-downloaded", {
      version: "0.2.0",
    });

    await handlers.get(APP_UPDATER_CHANNELS.installUpdate)?.();

    expect(markQuitting).toHaveBeenCalledOnce();
    expect(markQuitting.mock.invocationCallOrder[0]).toBeLessThan(
      updater.quitAndInstall.mock.invocationCallOrder.at(0) ?? 0
    );
    expect(updater.quitAndInstall.mock.calls).toHaveLength(1);
    expect(updater.quitAndInstall).toHaveBeenCalledWith(false, true);
  });

  it("keeps the restart state when install invocation fails", async () => {
    const { broadcastState, handlers, updater } = createHarness();

    updater.emit("update-downloaded", {
      version: "0.2.0",
    });
    updater.quitAndInstall.mockImplementation(() => {
      throw new Error("install failed");
    });

    await expect(
      handlers.get(APP_UPDATER_CHANNELS.installUpdate)?.()
    ).resolves.toMatchObject({ error: { code: "UPDATE_ERROR" }, ok: false });

    expect(broadcastState).toHaveBeenLastCalledWith({
      availableVersion: "0.2.0",
      currentVersion: "0.1.0",
      errorMessage: "Zucchini could not complete the update action.",
      progressPercent: 100,
      status: "downloaded",
    });
  });

  it("registers a manual check handler when updates are supported", async () => {
    const { handlers, updater } = createHarness();

    await handlers.get(APP_UPDATER_CHANNELS.checkForUpdates)?.();

    expect(updater.checkForUpdates.mock.calls).toHaveLength(1);
  });

  it("transitions manual checks to available when a release is found", async () => {
    const { broadcastState, handlers, updater } = createHarness();

    await handlers.get(APP_UPDATER_CHANNELS.checkForUpdates)?.();

    updater.emit("update-available", {
      version: "0.2.0",
    });

    expect(broadcastState).toHaveBeenLastCalledWith({
      availableVersion: "0.2.0",
      currentVersion: "0.1.0",
      errorMessage: null,
      progressPercent: null,
      status: "available",
    });
  });

  it("broadcasts state changes from updater events", () => {
    const { broadcastState, updater } = createHarness();

    updater.emit("update-available", {
      version: "0.2.0",
    });
    updater.emit("download-progress", {
      percent: 48.6,
    });

    expect(broadcastState).toHaveBeenLastCalledWith({
      availableVersion: "0.2.0",
      currentVersion: "0.1.0",
      errorMessage: null,
      progressPercent: 49,
      status: "downloading",
    });
  });

  it("keeps update errors visible after a version is found", () => {
    const { broadcastState, updater } = createHarness();

    updater.emit("update-available", {
      version: "0.2.0",
    });
    updater.emit("error", new Error("network down"));

    expect(broadcastState).toHaveBeenLastCalledWith({
      availableVersion: "0.2.0",
      currentVersion: "0.1.0",
      errorMessage: "Zucchini could not complete the update action.",
      progressPercent: null,
      status: "error",
    });
  });

  it("keeps downloaded updates restartable after updater errors", () => {
    const { broadcastState, updater } = createHarness();

    updater.emit("update-downloaded", {
      version: "0.2.0",
    });
    updater.emit("error", new Error("install failed"));

    expect(broadcastState).toHaveBeenLastCalledWith({
      availableVersion: "0.2.0",
      currentVersion: "0.1.0",
      errorMessage: "Zucchini could not complete the update action.",
      progressPercent: 100,
      status: "downloaded",
    });
  });

  it("stays unavailable when auto-updates are disabled", async () => {
    const { handlers, updater } = createHarness({ supportMode: "disabled" });

    await expect(
      handlers.get(APP_UPDATER_CHANNELS.getState)?.()
    ).resolves.toMatchObject({ data: { status: "unavailable" }, ok: true });
    await handlers.get(APP_UPDATER_CHANNELS.downloadUpdate)?.();
    vi.advanceTimersByTime(24 * 60 * 60 * 1000);

    expect(updater.downloadUpdate).not.toHaveBeenCalled();
    expect(updater.checkForUpdates).not.toHaveBeenCalled();
  });

  it("checks for updates shortly after startup", () => {
    const { updater } = createHarness();

    vi.advanceTimersByTime(15_000);

    expect(updater.checkForUpdates).toHaveBeenCalledOnce();
    expect(updater.autoDownload).toBe(false);
  });

  it("allows prerelease updates for prerelease app versions", () => {
    const { updater } = createHarness({
      currentVersion: "0.1.1-beta.9",
    });

    expect(updater.allowPrerelease).toBeTruthy();
  });

  it("does not allow prerelease updates for stable app versions", () => {
    const { updater } = createHarness({
      currentVersion: "0.1.1",
    });

    expect(updater.allowPrerelease).toBeFalsy();
  });

  it("enables the documented dev updater flow when dev-app-update.yml exists", () => {
    const { updater } = createHarness({ supportMode: "development" });

    expect(updater.forceDevUpdateConfig).toBe(true);
  });
});

describe("resolveAppUpdateSupportMode()", () => {
  it.each(["darwin", "linux"] as const)(
    "disables updates on %s",
    (platform) => {
      expect(
        resolveAppUpdateSupportMode({
          appIsPackaged: true,
          hasConfigFile: true,
          hasDevConfigFile: true,
          platform,
        })
      ).toBe("disabled");
    }
  );
  it("enables production updates on Windows", () => {
    expect(
      resolveAppUpdateSupportMode({
        appIsPackaged: true,
        hasConfigFile: true,
        hasDevConfigFile: false,
        platform: "win32",
      })
    ).toBe("production");
  });
  it("returns development when an unpackaged app has dev-app-update.yml", () => {
    expect(
      resolveAppUpdateSupportMode({
        appIsPackaged: false,
        hasConfigFile: false,
        hasDevConfigFile: true,
        platform: "win32",
      })
    ).toBe("development");
  });
});

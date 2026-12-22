import { BrowserWindow } from "electron";

import { clampFocusWidgetBounds } from "@/main/app/windows/focus-widget-bounds";
import { createFocusWidgetWindow } from "@/main/app/windows/focus-widget-window";
import { createMainWindow } from "@/main/app/windows/main-window";
import type { FocusTimerActionRequest } from "@/shared/contracts/api/desktop-api";
import { APP_IPC_CHANNELS } from "@/shared/contracts/ipc/app-channels";

interface WindowCoordinatorOptions {
  getIsQuitting: () => boolean;
  getTrayEnabled: () => boolean;
  quit: () => void;
}

export class WindowCoordinator {
  private focusWidgetWindow: BrowserWindow | null = null;
  private mainWindow: BrowserWindow | null = null;
  private readonly options: WindowCoordinatorOptions;

  constructor(options: WindowCoordinatorOptions) {
    this.options = options;
  }

  ensureMainWindow(): BrowserWindow {
    const { getIsQuitting, getTrayEnabled } = this.options;

    this.mainWindow ??= createMainWindow({
      onClosed: () => this.handleMainWindowClosed(),
      shouldHideOnClose: () => getTrayEnabled() && !getIsQuitting(),
    });
    return this.mainWindow;
  }

  ensureFocusWidgetWindow(): BrowserWindow {
    this.focusWidgetWindow ??= createFocusWidgetWindow({
      onClosed: () => {
        this.focusWidgetWindow = null;
      },
      shouldHideOnClose: () => !this.options.getIsQuitting(),
    });
    return this.focusWidgetWindow;
  }

  resizeFocusWidget(width: number, height: number): void {
    const window = this.focusWidgetWindow;
    window?.setBounds(
      clampFocusWidgetBounds({ ...window.getBounds(), height, width })
    );
  }

  showMainWindow(): BrowserWindow {
    const window = this.ensureMainWindow();
    if (window.isMinimized()) {
      window.restore();
    }
    window.show();
    window.focus();
    return window;
  }

  showFocusWidget(): void {
    const window = this.ensureFocusWidgetWindow();
    window.setBounds(clampFocusWidgetBounds(window.getBounds()));
    window.showInactive();
  }

  showWindDown(): void {
    const { webContents } = this.showMainWindow();
    const requestNavigation = () =>
      webContents.send(APP_IPC_CHANNELS.windDownNavigationRequested);

    if (webContents.isLoading()) {
      webContents.once("did-finish-load", requestNavigation);
    } else {
      requestNavigation();
    }
  }

  // The focus widget needs the same updates as the main window.
  // oxlint-disable-next-line eslint/class-methods-use-this
  broadcast(channel: string, payload: unknown): void {
    for (const window of BrowserWindow.getAllWindows()) {
      window.webContents.send(channel, payload);
    }
  }

  dispatchFocusTimerAction(request: FocusTimerActionRequest): void {
    const window =
      BrowserWindow.getFocusedWindow() ??
      this.mainWindow ??
      this.focusWidgetWindow;
    window?.webContents.send(
      APP_IPC_CHANNELS.focusTimerActionRequested,
      request
    );
  }

  private handleMainWindowClosed(): void {
    this.mainWindow = null;

    // The hidden focus widget would otherwise keep the app running.
    if (
      process.platform !== "darwin" &&
      !this.options.getIsQuitting() &&
      !this.options.getTrayEnabled()
    ) {
      this.options.quit();
    }
  }
}

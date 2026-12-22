import type { GlobalShortcut } from "electron";

import type {
  FocusTimerAction,
  FocusTimerShortcutRegistration,
  FocusTimerShortcutStatus,
} from "@/shared/contracts/api/desktop-api";
import type { AppSettings } from "@/shared/domain/settings";

const SHORTCUT_REGISTRATION_ERROR =
  "This shortcut could not be registered. It may already be in use by another app.";

const UNREGISTERED: FocusTimerShortcutRegistration = {
  accelerator: "",
  activeAccelerator: null,
  errorMessage: null,
  isRegistered: false,
};

export function createFocusTimerGlobalShortcutManager({
  globalShortcut,
  onAction,
}: {
  globalShortcut: Pick<
    GlobalShortcut,
    "isRegistered" | "register" | "unregister"
  >;
  onAction: (action: FocusTimerAction) => void;
}) {
  let status: FocusTimerShortcutStatus = {
    reset: UNREGISTERED,
    toggle: UNREGISTERED,
  };

  function unregister(action: FocusTimerAction): void {
    const { activeAccelerator } = status[action];
    if (activeAccelerator && globalShortcut.isRegistered(activeAccelerator)) {
      globalShortcut.unregister(activeAccelerator);
    }
  }

  function register(
    action: FocusTimerAction,
    accelerator: string
  ): FocusTimerShortcutRegistration {
    const previous = status[action].activeAccelerator;
    const tryRegister = (candidate: string) =>
      globalShortcut.register(candidate, () => onAction(action));

    if (previous !== accelerator) {
      unregister(action);
    }
    if (previous === accelerator || tryRegister(accelerator)) {
      return {
        accelerator,
        activeAccelerator: accelerator,
        errorMessage: null,
        isRegistered: true,
      };
    }

    return {
      accelerator,
      activeAccelerator: previous && tryRegister(previous) ? previous : null,
      errorMessage: SHORTCUT_REGISTRATION_ERROR,
      isRegistered: false,
    };
  }

  return {
    getStatus: () => status,
    register(
      settings: Pick<
        AppSettings,
        "resetFocusTimerShortcut" | "toggleFocusTimerShortcut"
      >
    ): FocusTimerShortcutStatus {
      status = {
        reset: register("reset", settings.resetFocusTimerShortcut),
        toggle: register("toggle", settings.toggleFocusTimerShortcut),
      };
      return status;
    },
    unregisterAll(): void {
      unregister("reset");
      unregister("toggle");
      status = { reset: UNREGISTERED, toggle: UNREGISTERED };
    },
  };
}

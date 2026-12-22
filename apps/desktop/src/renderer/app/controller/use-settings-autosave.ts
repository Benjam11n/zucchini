import { useEffect } from "react";

import { getSettingsFieldErrors } from "@/renderer/features/settings/lib/settings-form";
import { useSettingsStore } from "@/renderer/features/settings/state/settings-store";
import { useTodayStore } from "@/renderer/features/today/state/today-store";
import type { AppSettings } from "@/shared/domain/settings";

const AUTOSAVE_DELAY_MS = 600;

async function saveSettings(settingsDraft: AppSettings): Promise<void> {
  useSettingsStore.setState({ savePhase: "saving" });

  try {
    const settings = await window.desktop.command({
      payload: settingsDraft,
      type: "settings.update",
    });
    useTodayStore.setState(({ todayState }) => ({
      todayState: todayState && { ...todayState, settings },
    }));
    // Keep edits that were made while this save was running.
    if (useSettingsStore.getState().settingsDraft === settingsDraft) {
      useSettingsStore.setState({ savePhase: "idle", settingsDraft: null });
    }
  } catch {
    useSettingsStore.setState({ savePhase: "error" });
  }
}

export function useSettingsAutosave(): void {
  const settingsDraft = useSettingsStore((state) => state.settingsDraft);

  useEffect(() => {
    if (!settingsDraft) {
      return;
    }

    const fieldErrors = getSettingsFieldErrors(settingsDraft);
    if (fieldErrors) {
      useSettingsStore.setState({ fieldErrors, savePhase: "invalid" });
      return;
    }

    useSettingsStore.setState({ fieldErrors: {}, savePhase: "pending" });
    const timeoutId = window.setTimeout(() => {
      void saveSettings(settingsDraft);
    }, AUTOSAVE_DELAY_MS);

    return () => window.clearTimeout(timeoutId);
  }, [settingsDraft]);
}

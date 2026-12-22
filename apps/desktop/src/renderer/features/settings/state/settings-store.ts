import { create } from "zustand";

import type { SettingsFieldErrors } from "@/renderer/features/settings/settings.types";
import type { AppSettings } from "@/shared/domain/settings";

interface SettingsStoreState {
  /** Edits that are not saved yet. */
  settingsDraft: AppSettings | null;
  fieldErrors: SettingsFieldErrors;
  savePhase: "error" | "idle" | "invalid" | "pending" | "saving";
}

export const useSettingsStore = create<SettingsStoreState>()(() => ({
  fieldErrors: {},
  savePhase: "idle",
  settingsDraft: null,
}));

export function changeSettings(settingsDraft: AppSettings): void {
  useSettingsStore.setState({ settingsDraft });
}

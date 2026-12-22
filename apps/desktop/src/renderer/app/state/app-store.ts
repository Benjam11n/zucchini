import { create } from "zustand";

export type AppTab =
  | "focus"
  | "history"
  | "insights"
  | "settings"
  | "today"
  | "windDown";

interface AppStoreState {
  bootError: string | null;
  tab: AppTab;
}

export const useAppStore = create<AppStoreState>()(() => ({
  bootError: null,
  tab: "today",
}));

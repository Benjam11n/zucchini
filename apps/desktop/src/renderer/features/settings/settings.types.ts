import type { AppSettings } from "@/shared/domain/settings";

export type SettingsFieldErrors = Partial<Record<keyof AppSettings, string>>;

export interface SettingsCardProps {
  fieldErrors: SettingsFieldErrors;
  onChange: (settings: AppSettings) => void;
  settings: AppSettings;
}

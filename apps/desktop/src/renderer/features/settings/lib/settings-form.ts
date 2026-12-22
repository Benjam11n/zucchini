import "@/renderer/shared/lib/zod-config";
import type { SettingsFieldErrors } from "@/renderer/features/settings/settings.types";
import { appSettingsSchema } from "@/shared/domain/schemas/settings";
import type { AppSettings } from "@/shared/domain/settings";

export function getSettingsFieldErrors(
  settings: AppSettings
): SettingsFieldErrors | null {
  const { error } = appSettingsSchema.safeParse(settings);
  if (!error) {
    return null;
  }

  const fieldErrors: SettingsFieldErrors = {};
  for (const { message, path } of error.issues) {
    fieldErrors[path[0] as keyof AppSettings] ??= message;
  }
  return fieldErrors;
}

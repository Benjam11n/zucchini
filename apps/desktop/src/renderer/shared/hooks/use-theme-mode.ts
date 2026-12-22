import { useEffect } from "react";

import { useMediaQuery } from "@/renderer/shared/hooks/use-media-query";
import type { ThemeMode } from "@/shared/domain/settings";

export function useThemeMode(themeMode: ThemeMode): void {
  const prefersDark = useMediaQuery("(prefers-color-scheme: dark)");
  const isDark = themeMode === "system" ? prefersDark : themeMode === "dark";

  useEffect(() => {
    document.documentElement.classList.toggle("dark", isDark);
  }, [isDark]);
}

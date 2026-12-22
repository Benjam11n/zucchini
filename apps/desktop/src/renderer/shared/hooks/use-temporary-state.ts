import { useEffect, useState } from "react";

/** State that clears itself `timeoutMs` after it was last set. */
export function useTemporaryState<T>(timeoutMs: number) {
  const [value, setValue] = useState<T | null>(null);

  useEffect(() => {
    if (value === null) {
      return;
    }

    const timeoutId = window.setTimeout(() => setValue(null), timeoutMs);
    return () => window.clearTimeout(timeoutId);
  }, [timeoutMs, value]);

  return [value, setValue] as const;
}

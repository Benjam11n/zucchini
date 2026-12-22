import { useEffect, useState } from "react";

import { getErrorMessage } from "@/renderer/shared/lib/error-message";
import type { AppUpdateState } from "@/shared/contracts/app-updater";

export function useAppUpdaterState() {
  const [state, setState] = useState<AppUpdateState | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isPending, setIsPending] = useState(false);

  const run = async (action: () => Promise<void>): Promise<void> => {
    setError(null);
    setIsPending(true);
    try {
      await action();
    } catch (actionError) {
      setError(getErrorMessage(actionError));
    } finally {
      setIsPending(false);
    }
  };

  useEffect(() => {
    const showState = (nextState: AppUpdateState) => {
      setError(null);
      setState(nextState);
    };

    const loadState = async () => {
      try {
        showState(await window.updater.getState());
      } catch (loadError) {
        setError(getErrorMessage(loadError));
      }
    };
    void loadState();

    return window.updater.onStateChange(showState);
  }, []);

  /** Moves the update one step on: check, download, or install. */
  const runNextStep = (): Promise<void> => {
    if (state?.status === "downloaded") {
      return run(window.updater.installUpdate);
    }
    return run(
      state?.availableVersion
        ? window.updater.downloadUpdate
        : window.updater.checkForUpdates
    );
  };

  return {
    error,
    isBusy:
      isPending ||
      state?.status === "checking" ||
      state?.status === "downloading",
    runNextStep,
    state,
  };
}

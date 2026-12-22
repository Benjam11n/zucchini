import { Download, RotateCcw, Rocket } from "lucide-react";
import { useEffect, useEffectEvent, useState } from "react";
import { toast } from "sonner";

import { Spinner } from "@/renderer/shared/components/ui/spinner";
import { useAppUpdaterState } from "@/renderer/shared/hooks/use-app-updater-state";
import { STORAGE_KEYS } from "@/renderer/shared/lib/storage";

const UPDATE_TOAST_ID = "app-update";

const COPY = {
  available: {
    actionLabel: "Download update",
    icon: <Download className="size-4" />,
    title: "Update available",
  },
  downloaded: {
    actionLabel: "Restart to update",
    icon: <Rocket className="size-4" />,
    title: "Update ready",
  },
  downloading: { actionLabel: "", icon: null, title: "Downloading update" },
  error: {
    actionLabel: "Retry update",
    icon: <RotateCcw className="size-4" />,
    title: "Update failed",
  },
};

export function UpdateToast() {
  const { error, isBusy, runNextStep, state } = useAppUpdaterState();
  const [dismissedVersion, setDismissedVersion] = useState(() =>
    localStorage.getItem(STORAGE_KEYS.dismissedUpdate)
  );
  const runAction = useEffectEvent(runNextStep);

  useEffect(() => {
    const version = state?.availableVersion;
    if (
      !version ||
      version === dismissedVersion ||
      state.status === "checking" ||
      state.status === "idle" ||
      state.status === "unavailable"
    ) {
      toast.dismiss(UPDATE_TOAST_ID);
      return;
    }

    const { actionLabel, icon, title } = COPY[state.status];

    toast(title, {
      action: isBusy
        ? undefined
        : { label: actionLabel, onClick: () => void runAction() },
      cancel: {
        label: "Dismiss",
        onClick: () => {
          localStorage.setItem(STORAGE_KEYS.dismissedUpdate, version);
          setDismissedVersion(version);
        },
      },
      description:
        error ??
        state.errorMessage ??
        (state.status === "downloading"
          ? `${state.progressPercent ?? 0}% complete`
          : `Version ${version} is ${state.status === "downloaded" ? "ready" : "available"}`),
      duration: Number.POSITIVE_INFINITY,
      icon: isBusy ? <Spinner className="size-4" /> : icon,
      id: UPDATE_TOAST_ID,
    });
  }, [dismissedVersion, error, isBusy, state]);

  return null;
}

// @vitest-environment jsdom

import { fireEvent, render, screen, waitFor } from "@testing-library/react";

import { STORAGE_KEYS } from "@/renderer/shared/lib/storage";
import {
  IDLE_UPDATE_STATE,
  setUpdaterState,
} from "@/test/fixtures/updater-api-mock";

import { UpdateSettingsCard } from "./update-settings-card";

describe(UpdateSettingsCard, () => {
  it("checks for updates and shows the version it finds", async () => {
    localStorage.setItem(STORAGE_KEYS.dismissedUpdate, "0.1.1-beta.10");
    const updater = setUpdaterState(IDLE_UPDATE_STATE);
    render(<UpdateSettingsCard />);

    fireEvent.click(
      await screen.findByRole("button", { name: "Check for updates" })
    );

    await waitFor(() => expect(updater.checkForUpdates).toHaveBeenCalled());
    expect(localStorage.getItem(STORAGE_KEYS.dismissedUpdate)).toBeNull();

    updater.emitStateChange({
      ...IDLE_UPDATE_STATE,
      availableVersion: "0.1.1-beta.10",
      status: "available",
    });

    await expect(
      screen.findByText("Version 0.1.1-beta.10 is available.")
    ).resolves.toBeInTheDocument();
  });

  it("stays hidden when updates are not supported", async () => {
    const updater = setUpdaterState({
      ...IDLE_UPDATE_STATE,
      status: "unavailable",
    });
    render(<UpdateSettingsCard />);

    await waitFor(() => expect(updater.getState).toHaveBeenCalled());
    expect(screen.queryByText("App updates")).not.toBeInTheDocument();
  });
});

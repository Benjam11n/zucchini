// @vitest-environment jsdom

import { act, render, waitFor } from "@testing-library/react";
import type { ExternalToast } from "sonner";

import type { AppUpdateState } from "@/shared/contracts/app-updater";
import {
  IDLE_UPDATE_STATE,
  setUpdaterState,
} from "@/test/fixtures/updater-api-mock";

import { UpdateToast } from "./update-toast";

const toastMock = vi.hoisted(() =>
  Object.assign(vi.fn(), { dismiss: vi.fn() })
);

vi.mock(import("sonner"), async (importOriginal) => ({
  ...(await importOriginal()),
  toast: toastMock as never,
}));

const AVAILABLE_UPDATE: AppUpdateState = {
  ...IDLE_UPDATE_STATE,
  availableVersion: "0.1.1-beta.10",
  status: "available",
};

function clickLatestToast(button: "action" | "cancel"): void {
  const options = toastMock.mock.calls.at(-1)?.[1] as ExternalToast;
  act(() => {
    (options[button] as unknown as { onClick: () => void }).onClick();
  });
}

async function expectToast(title: string, description: string) {
  await waitFor(() => {
    expect(toastMock).toHaveBeenLastCalledWith(
      title,
      expect.objectContaining({ description })
    );
  });
}

describe(UpdateToast, () => {
  beforeEach(() => {
    localStorage.clear();
    toastMock.mockClear();
  });

  it.each(["idle", "unavailable"] as const)(
    "shows nothing while the updater is %s",
    async (status) => {
      const updater = setUpdaterState({ ...IDLE_UPDATE_STATE, status });
      render(<UpdateToast />);

      await waitFor(() => expect(updater.getState).toHaveBeenCalledTimes(1));
      expect(toastMock).not.toHaveBeenCalled();
    }
  );

  it("downloads an available update", async () => {
    const updater = setUpdaterState(AVAILABLE_UPDATE);
    render(<UpdateToast />);
    await expectToast("Update available", "Version 0.1.1-beta.10 is available");

    clickLatestToast("action");

    await waitFor(() => expect(updater.downloadUpdate).toHaveBeenCalled());
  });

  it("installs a downloaded update", async () => {
    const updater = setUpdaterState({
      ...AVAILABLE_UPDATE,
      status: "downloaded",
    });
    render(<UpdateToast />);
    await expectToast("Update ready", "Version 0.1.1-beta.10 is ready");

    clickLatestToast("action");

    await waitFor(() => expect(updater.installUpdate).toHaveBeenCalled());
  });

  it("keeps a dismissed version hidden but shows the next one", async () => {
    const updater = setUpdaterState(AVAILABLE_UPDATE);
    const { unmount } = render(<UpdateToast />);
    await expectToast("Update available", "Version 0.1.1-beta.10 is available");
    clickLatestToast("cancel");
    unmount();
    toastMock.mockClear();

    render(<UpdateToast />);
    await waitFor(() => expect(updater.getState).toHaveBeenCalledTimes(2));
    expect(toastMock).not.toHaveBeenCalled();

    act(() => {
      updater.emitStateChange({
        ...AVAILABLE_UPDATE,
        availableVersion: "0.1.1-beta.11",
      });
    });
    await expectToast("Update available", "Version 0.1.1-beta.11 is available");
  });
});

// @vitest-environment jsdom

import { act, renderHook } from "@testing-library/react";

import { useSettingsAutosave } from "@/renderer/app/controller/use-settings-autosave";
import {
  changeSettings,
  useSettingsStore,
} from "@/renderer/features/settings/state/settings-store";
import { createDefaultAppSettings } from "@/shared/domain/settings";
import { installMockDesktopApi } from "@/test/fixtures/desktop-api-mock";

const change = async (reminderSnoozeMinutes: number) => {
  act(() =>
    changeSettings({ ...createDefaultAppSettings(), reminderSnoozeMinutes })
  );
  await act(() => vi.advanceTimersByTimeAsync(600));
};

describe("useSettingsAutosave()", () => {
  const save = vi.fn((command: { payload: unknown }) => command.payload);

  beforeEach(() => {
    vi.useFakeTimers();
    save.mockClear();
    installMockDesktopApi({ commands: { "settings.update": save } });
    renderHook(() => useSettingsAutosave());
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("saves valid changes after a pause", async () => {
    await change(30);

    expect(save).toHaveBeenCalledOnce();
    expect(useSettingsStore.getState()).toMatchObject({
      savePhase: "idle",
      settingsDraft: null,
    });
  });

  it("does not save invalid changes", async () => {
    await change(0);

    expect(save).not.toHaveBeenCalled();
    expect(useSettingsStore.getState()).toMatchObject({
      fieldErrors: { reminderSnoozeMinutes: expect.any(String) },
      savePhase: "invalid",
    });
  });
});

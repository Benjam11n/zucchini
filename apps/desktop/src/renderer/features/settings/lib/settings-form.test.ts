import { getSettingsFieldErrors } from "@/renderer/features/settings/lib/settings-form";
import { createDefaultAppSettings } from "@/shared/domain/settings";

const settings = createDefaultAppSettings();

describe("getSettingsFieldErrors()", () => {
  it("accepts the default settings", () => {
    expect(getSettingsFieldErrors(settings)).toBeNull();
  });

  it("returns an error for each invalid field", () => {
    expect(
      getSettingsFieldErrors({
        ...settings,
        focusCyclesBeforeLongBreak: Number.NaN,
        reminderSnoozeMinutes: 1.5,
        reminderTime: "25:99",
        toggleFocusTimerShortcut: "",
      })
    ).toEqual({
      focusCyclesBeforeLongBreak:
        "Cycles before a long break must be between 1 and 12.",
      reminderSnoozeMinutes:
        "Reminder snooze minutes must be between 1 and 240.",
      reminderTime: "Reminder time must use HH:MM 24-hour format.",
      toggleFocusTimerShortcut: expect.stringContaining(
        "Global shortcuts must use"
      ),
    });
  });

  it("compares the two break lengths", () => {
    expect(
      getSettingsFieldErrors({
        ...settings,
        focusLongBreakSeconds: 60,
        focusShortBreakSeconds: 120,
      })
    ).toEqual({
      focusLongBreakSeconds:
        "Long break duration must be greater than or equal to short break duration.",
    });
  });

  it("never evaluates code, which the renderer CSP blocks", async () => {
    const evaluate = vi.fn();
    vi.resetModules();
    vi.stubGlobal("Function", evaluate);

    try {
      const form = await import("./settings-form");
      expect(form.getSettingsFieldErrors(settings)).toBeNull();
      expect(evaluate).not.toHaveBeenCalled();
    } finally {
      vi.unstubAllGlobals();
    }
  });
});

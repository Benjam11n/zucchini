import { FOCUS_TIMER_SHORTCUT_DEFAULTS } from "@/shared/domain/keyboard-shortcuts";
import {
  createDefaultFocusTimerShortcutSettings,
  normalizeGlobalShortcutAccelerator,
} from "@/shared/domain/settings";

describe("focus timer shortcut settings", () => {
  it("uses platform-specific defaults", () => {
    expect(createDefaultFocusTimerShortcutSettings(true)).toStrictEqual({
      resetFocusTimerShortcut: FOCUS_TIMER_SHORTCUT_DEFAULTS.darwin.reset,
      toggleFocusTimerShortcut: FOCUS_TIMER_SHORTCUT_DEFAULTS.darwin.toggle,
    });
    expect(createDefaultFocusTimerShortcutSettings(false)).toStrictEqual({
      resetFocusTimerShortcut: FOCUS_TIMER_SHORTCUT_DEFAULTS.other.reset,
      toggleFocusTimerShortcut: FOCUS_TIMER_SHORTCUT_DEFAULTS.other.toggle,
    });
  });

  it.each(["", "Command+Option", "Space", "Globe+Space", "Fn+Space", "A+B"])(
    "rejects the unsupported accelerator %j",
    (accelerator) => {
      expect(normalizeGlobalShortcutAccelerator(accelerator)).toBeNull();
    }
  );

  it("normalizes accelerators for duplicate detection", () => {
    expect(normalizeGlobalShortcutAccelerator("Option+Command+Space")).toBe(
      "command+option+space"
    );
  });
});

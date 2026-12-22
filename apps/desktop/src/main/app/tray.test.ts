import { Menu, Tray } from "electron";

import { createDefaultAppSettings } from "@/shared/domain/settings";

import { createAppTray } from "./tray";

vi.mock("electron", () => ({
  Menu: { buildFromTemplate: vi.fn((template: unknown) => template) },
  Tray: vi.fn(
    class {
      destroy = vi.fn();
      on = vi.fn();
      setContextMenu = vi.fn();
      setToolTip = vi.fn();
    }
  ),
  app: { getAppPath: () => "/mocked" },
  nativeImage: { createFromPath: () => ({ resize: () => ({}) }) },
}));

const traySettings = { ...createDefaultAppSettings(), minimizeToTray: true };

function createTray() {
  return createAppTray({
    onOpen: vi.fn(),
    onOpenWidget: vi.fn(),
    onQuit: vi.fn(),
    onSnooze: vi.fn(),
  });
}

describe("createAppTray()", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("creates one tray and removes it when minimize-to-tray is disabled", () => {
    const tray = createTray();

    tray.applySettings(traySettings);
    tray.applySettings(traySettings);
    expect(Tray).toHaveBeenCalledOnce();

    tray.applySettings({ ...traySettings, minimizeToTray: false });
    expect(vi.mocked(Tray).mock.instances[0]?.destroy).toHaveBeenCalledOnce();
  });

  it.each([true, false])(
    "matches the snooze item to reminderEnabled %s",
    (reminderEnabled) => {
      createTray().applySettings({ ...traySettings, reminderEnabled });

      expect(Menu.buildFromTemplate).toHaveBeenCalledWith(
        expect.arrayContaining([
          expect.objectContaining({
            enabled: reminderEnabled,
            label: "Snooze reminders for 15 min",
          }),
        ])
      );
    }
  );
});

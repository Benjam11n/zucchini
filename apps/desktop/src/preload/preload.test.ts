import type * as ElectronModule from "electron";
import type { ContextBridge, IpcRenderer } from "electron";

import type { DesktopApi } from "@/shared/contracts/api/desktop-api";
import type { AppUpdaterApi } from "@/shared/contracts/app-updater";

const exposed = new Map<string, unknown>();
const invoke = vi.fn();
const on = vi.fn();
const removeListener = vi.fn();

vi.mock<typeof ElectronModule>(import("electron"), () => {
  const contextBridge = {
    exposeInMainWorld: vi.fn((key: string, value: unknown) => {
      exposed.set(key, value);
    }),
  } as unknown as ContextBridge;

  const ipcRenderer = {
    invoke,
    on,
    removeListener,
  } as unknown as IpcRenderer;

  return {
    contextBridge,
    ipcRenderer,
  };
});

describe("preload desktop API", () => {
  async function loadPreloadModule(): Promise<void> {
    exposed.clear();
    invoke.mockReset();
    on.mockReset();
    removeListener.mockReset();
    vi.resetModules();
    await import("./preload");
  }

  function getDesktopApi(): DesktopApi {
    return exposed.get("desktop") as DesktopApi;
  }

  function getUpdaterApi(): AppUpdaterApi {
    return exposed.get("updater") as AppUpdaterApi;
  }

  it("sends queries over the query channel and returns their data", async () => {
    await loadPreloadModule();
    invoke.mockResolvedValue({ data: "today", ok: true });

    await expect(getDesktopApi().query({ type: "today.get" })).resolves.toBe(
      "today"
    );
    expect(invoke).toHaveBeenCalledWith("app:query", { type: "today.get" });
  });

  it("throws AppIpcError instances for error responses", async () => {
    await loadPreloadModule();
    const error = {
      code: "VALIDATION_ERROR",
      details: ["habitId: Invalid input"],
      message: "Invalid payload for habit id.",
    };
    invoke.mockResolvedValue({ error, ok: false });

    await expect(
      getDesktopApi().query({ type: "today.get" })
    ).rejects.toMatchObject({ ...error, name: "AppIpcError" });
    await expect(getUpdaterApi().getState()).rejects.toMatchObject(error);
  });

  it("subscribes to broadcasts without exposing the IPC event", async () => {
    await loadPreloadModule();
    const listener = vi.fn();
    const unsubscribe = getDesktopApi().onFocusTimerActionRequested(listener);
    const [channel, handler] = on.mock.calls[0] as [
      string,
      (event: object, payload: unknown) => void,
    ];
    const payload = { action: "toggle", source: "global-shortcut" };

    handler({}, payload);
    unsubscribe();

    expect(channel).toBe("app:focusTimerActionRequested");
    expect(listener).toHaveBeenCalledExactlyOnceWith(payload);
    expect(removeListener).toHaveBeenCalledExactlyOnceWith(channel, handler);
  });
});

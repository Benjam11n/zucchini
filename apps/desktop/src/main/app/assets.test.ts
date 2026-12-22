import path from "node:path";

import type * as ElectronModule from "electron";

describe("main asset helpers", () => {
  it("resolves the runtime icon from the app path", async () => {
    const appPath = "/Users/tester/Zucchini";

    vi.resetModules();
    vi.doMock(import("electron"), (): Partial<typeof ElectronModule> => ({
      app: {
        getAppPath: () => appPath,
        isPackaged: false,
      } as ElectronModule.App,
    }));

    const { resolveRuntimeIconPath } = await import("./assets");

    expect(resolveRuntimeIconPath()).toBe(
      path.join(appPath, "build", "icon.png")
    );
  });
});

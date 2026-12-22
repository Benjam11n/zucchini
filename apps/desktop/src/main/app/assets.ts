import path from "node:path";

import { app } from "electron";

function resolveMainAssetPath(...segments: string[]): string {
  return path.join(app.getAppPath(), ...segments);
}

export function resolveRuntimeIconPath(): string {
  return resolveMainAssetPath("build", "icon.png");
}

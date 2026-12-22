import path from "node:path";

import { app } from "electron";

export function getRuntimeIconPath(): string {
  return path.join(app.getAppPath(), "build", "icon.png");
}

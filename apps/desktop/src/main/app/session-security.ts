import type { Session } from "electron";

import type { Logger } from "@/main/app/logger";

export function configureSessionSecurity(
  session: Pick<
    Session,
    "setPermissionCheckHandler" | "setPermissionRequestHandler"
  >,
  log: Pick<Logger, "warn">
): void {
  session.setPermissionCheckHandler(
    (webContents, permission, requestingOrigin) => {
      log.warn("Blocked Electron permission check.", {
        permission,
        rendererUrl: webContents?.getURL() ?? null,
        requestingOrigin,
      });
      return false;
    }
  );

  session.setPermissionRequestHandler(
    (webContents, permission, callback, details) => {
      log.warn("Blocked Electron permission request.", {
        permission,
        rendererUrl: webContents.getURL(),
        requestingUrl: details.requestingUrl,
      });
      // Electron requires a synchronous callback decision for permission prompts.
      const denyPermission = callback;
      denyPermission(false);
    }
  );
}

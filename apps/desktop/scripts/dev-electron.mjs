import { spawn, spawnSync } from "node:child_process";
import { once } from "node:events";
import { watch } from "node:fs";
import { access } from "node:fs/promises";
import { join } from "node:path";
import { setTimeout as delay } from "node:timers/promises";

import { desktopDir, resolveElectronPath } from "./electron-launcher.mjs";

const port = Number(process.env.ELECTRON_RENDERER_PORT ?? 5173);
const devServerUrl = `http://127.0.0.1:${port}`;
const requiredFiles = ["dist-electron/main.js", "dist-electron/preload.js"];
const watchedFiles = new Set(["main.js", "preload.js"]);
const forcedShutdownTimeoutMs = 1500;
const restartDebounceMs = 120;
const waitRetryMs = 100;

async function waitForFile(filePath) {
  while (true) {
    try {
      await access(filePath);
      return;
    } catch {
      await delay(waitRetryMs);
    }
  }
}

async function waitForDevServer() {
  while (true) {
    try {
      const response = await fetch(devServerUrl);
      await response.body?.cancel();
      return;
    } catch {
      await delay(waitRetryMs);
    }
  }
}

await Promise.all([waitForDevServer(), ...requiredFiles.map(waitForFile)]);

const childEnv = { ...process.env };
delete childEnv.ELECTRON_RUN_AS_NODE;

let shuttingDown = false;
let restartTimer = null;
let currentApp = null;
let restartQueue = Promise.resolve();
const expectedExits = new WeakSet();
let launchCount = 0;

function killChildTreeByPid(pid, signal) {
  if (process.platform === "win32" || typeof pid !== "number") {
    return;
  }

  spawnSync("pkill", [`-${signal}`, "-P", String(pid)], { stdio: "ignore" });
}

function cleanupStaleDevApps() {
  if (process.platform === "win32") {
    return;
  }

  spawnSync("pkill", ["-f", "--", `--zucchini-dev-root=${desktopDir}`], {
    stdio: "ignore",
  });
}

function startApp() {
  if (shuttingDown || currentApp !== null) {
    return;
  }

  const app = spawn(
    resolveElectronPath(),
    [`--zucchini-dev-root=${desktopDir}`, "dist-electron/main.js"],
    {
      cwd: desktopDir,
      env: {
        ...childEnv,
        VITE_DEV_SERVER_URL: devServerUrl,
        ZUCCHINI_ELECTRON_RESTART: launchCount > 0 ? "true" : "false",
      },
      stdio: "inherit",
    }
  );

  currentApp = app;
  launchCount += 1;

  app.once("error", () => {
    if (currentApp === app) {
      currentApp = null;
    }

    if (!shuttingDown) {
      scheduleRestart();
    }
  });

  app.once("exit", () => {
    if (currentApp === app) {
      currentApp = null;
    }

    if (!shuttingDown && !expectedExits.has(app)) {
      scheduleRestart();
    }
  });
}

async function stopApp() {
  const app = currentApp;
  if (!app) {
    return;
  }

  currentApp = null;
  expectedExits.add(app);

  const exitPromise = once(app, "exit");

  app.kill("SIGTERM");
  killChildTreeByPid(app.pid, "TERM");

  const exitedGracefully = await Promise.race([
    exitPromise.then(() => true),
    delay(forcedShutdownTimeoutMs, false),
  ]);

  if (exitedGracefully) {
    return;
  }

  app.kill("SIGKILL");
  killChildTreeByPid(app.pid, "KILL");
  await exitPromise;
}

function scheduleRestart() {
  if (shuttingDown) {
    return;
  }

  if (restartTimer) {
    clearTimeout(restartTimer);
  }

  restartTimer = setTimeout(() => {
    restartTimer = null;
    restartQueue = (async () => {
      try {
        await restartQueue;
      } catch (error) {
        console.warn("Previous Electron restart failed.", error);
      }

      await stopApp();
      if (!shuttingDown) {
        startApp();
      }
    })();
  }, restartDebounceMs);
}

async function shutdown(exitCode) {
  if (shuttingDown) {
    return;
  }
  shuttingDown = true;

  if (restartTimer) {
    clearTimeout(restartTimer);
    restartTimer = null;
  }

  await stopApp();
  process.exit(exitCode);
}

watch(join(desktopDir, "dist-electron"), (_eventType, filename) => {
  if (watchedFiles.has(filename)) {
    scheduleRestart();
  }
});
cleanupStaleDevApps();
startApp();

function requestShutdown(exitCode) {
  void (async () => {
    try {
      await shutdown(exitCode);
    } catch (error) {
      console.error("Failed to shut down Electron dev process.", error);
      process.exit(1);
    }
  })();
}

process.once("SIGINT", () => {
  requestShutdown(130);
});
process.once("SIGTERM", () => {
  requestShutdown(143);
});
process.once("SIGHUP", () => {
  requestShutdown(129);
});

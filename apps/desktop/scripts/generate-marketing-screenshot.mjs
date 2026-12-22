/** Photographs the built app, filled with demo data, for the website. */
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

import { _electron } from "@playwright/test";
import sharp from "sharp";

const desktopDir = path.resolve(import.meta.dirname, "..");
const outputPath = path.resolve(
  desktopDir,
  "../web/public/product/zucchini-app-preview.webp"
);

function runPnpm(...args) {
  const { status } = spawnSync("pnpm", args, {
    cwd: desktopDir,
    stdio: "inherit",
  });
  if (status !== 0) {
    throw new Error(`pnpm ${args.join(" ")} failed.`);
  }
}

const userData = fs.realpathSync(
  fs.mkdtempSync(path.join(os.tmpdir(), "zucchini-screenshot-"))
);

try {
  runPnpm("run", "build");
  runPnpm(
    "run",
    "testdata:generate",
    "--days=30",
    `--output=${path.join(userData, "zucchini.db")}`
  );

  const app = await _electron.launch({
    args: [`--user-data-dir=${userData}`, "."],
    colorScheme: "dark",
    cwd: desktopDir,
  });
  try {
    const isMainWindow = (page) => !page.url().includes("view=widget");
    const page =
      app.windows().find(isMainWindow) ??
      (await app.waitForEvent("window", { predicate: isMainWindow }));

    // The past days load last.
    await page.getByText("Missed").first().waitFor();
    const image = await page.screenshot({ animations: "disabled" });
    await sharp(image)
      .resize({ width: 1440, withoutEnlargement: true })
      .webp({ quality: 88 })
      .toFile(outputPath);
  } finally {
    await app.close();
  }
  console.log(`Wrote ${outputPath}`);
} finally {
  fs.rmSync(userData, { force: true, recursive: true });
}

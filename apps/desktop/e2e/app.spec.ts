import { mkdtempSync, realpathSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

import { _electron, expect, test } from "@playwright/test";
import type { ElectronApplication, Page } from "@playwright/test";

/** Each page with text that only shows once the page has loaded. */
const PAGES = [
  ["Focus", "Focused work timer"],
  ["Wind Down", "No wind down actions yet."],
  ["Insights", "No insights yet"],
  ["History", "1 tracked days"],
  ["Settings", "Appearance"],
] as const;

let app: ElectronApplication;
let userData: string;

async function launch(): Promise<Page> {
  app = await _electron.launch({
    args: [`--user-data-dir=${userData}`, "."],
    cwd: path.join(__dirname, ".."),
  });
  // Never touch real data if the switch stops working.
  expect(
    await app.evaluate((electron) => electron.app.getPath("userData"))
  ).toBe(userData);

  const isMainWindow = (page: Page) => !page.url().includes("view=widget");
  return (
    app.windows().find(isMainWindow) ??
    app.waitForEvent("window", { predicate: isMainWindow })
  );
}

test.beforeEach(() => {
  userData = realpathSync(mkdtempSync(path.join(tmpdir(), "zucchini-e2e-")));
});

test.afterEach(async () => {
  await app.close();
  rmSync(userData, { force: true, recursive: true });
});

test("adds a habit, opens every page, and keeps it completed after a restart", async () => {
  let page = await launch();
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));

  await page.getByRole("button", { name: "Manage" }).click();
  await page.getByLabel("Name", { exact: true }).fill("Eat zucchini");
  await page.getByRole("button", { name: "Add habit" }).click();
  await expect(page.getByText('Added "Eat zucchini".')).toBeVisible();
  await page.keyboard.press("Escape");

  const habit = page.getByRole("checkbox", { name: "Eat zucchini" });
  await expect(habit).not.toBeChecked();
  await habit.click();
  await expect(habit).toBeChecked();
  await expect(page.getByText("Best: 1 day")).toBeVisible();

  for (const [name, text] of PAGES) {
    await page.getByRole("tab", { exact: true, name }).click();
    await expect(page.getByText(text)).toBeVisible();
  }
  expect(errors).toEqual([]);

  await app.close();
  page = await launch();
  await expect(
    page.getByRole("checkbox", { name: "Eat zucchini" })
  ).toBeChecked();
});

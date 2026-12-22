import { once } from "node:events";
import fs from "node:fs";
import path from "node:path";

import type { App, BrowserWindow } from "electron";

import type { Logger } from "@/main/app/logger";
import type { SqliteAppRepository } from "@/main/infra/persistence/sqlite-app-repository";
import type { ApplicationService } from "@/main/ports/application-service";
import { addDays } from "@/shared/domain/date-key";
import type { TodayState } from "@/shared/read-models/today-state";

/** Resolves to true once the page is marked ready and its fonts are painted. */
const SCREENSHOT_READY_SCRIPT = `
(async () => {
  const deadline = Date.now() + 15000;
  while (!document.querySelector("[data-screenshot-ready='true']")) {
    if (Date.now() > deadline) return false;
    await new Promise((resolve) => setTimeout(resolve, 100));
  }
  await document.fonts.ready;
  await new Promise((resolve) =>
    requestAnimationFrame(() => requestAnimationFrame(resolve))
  );
  return true;
})();
`;

const MARKETING_HABITS = [
  { category: "nutrition", name: "Prep lunch", progress: 1, targetCount: 1 },
  {
    category: "productivity",
    name: "Deep work block",
    progress: 2,
    targetCount: 3,
  },
  { category: "fitness", name: "Morning walk", progress: 1, targetCount: 1 },
  { category: "nutrition", name: "Hydrate", progress: 3, targetCount: 4 },
  {
    category: "productivity",
    name: "Plan tomorrow",
    progress: 0,
    targetCount: 1,
  },
  { category: "fitness", name: "Stretch", progress: 0, targetCount: 1 },
  { category: "nutrition", name: "Eat zucchini", progress: 1, targetCount: 1 },
] as const;

const HISTORY_COMPLETION_PATTERN = [1, 0.85, 0.7, 1, 0.55, 0.85, 0.4] as const;

export function isScreenshotMode(): boolean {
  return process.env["ZUCCHINI_SCREENSHOT_MODE"] === "1";
}

async function waitForMainWindowLoad(window: BrowserWindow): Promise<void> {
  if (!window.webContents.isLoading()) {
    return;
  }

  const loadFailed = async () => {
    const [, code, description] = await once(
      window.webContents,
      "did-fail-load"
    );
    throw new Error(`Window load failed (${code}): ${description}`);
  };

  await Promise.race([
    once(window.webContents, "did-finish-load"),
    loadFailed(),
  ]);
}

export function configureScreenshotUserDataPath(app: App): void {
  const userDataPath = process.env["ZUCCHINI_SCREENSHOT_USER_DATA_PATH"];

  if (!isScreenshotMode() || !userDataPath) {
    return;
  }

  fs.mkdirSync(userDataPath, { recursive: true });
  app.setPath("userData", userDataPath);
}

function seedMarketingHistory(
  repository: SqliteAppRepository,
  todayDate: string,
  habits: TodayState["habits"]
): void {
  const dailyHabits = habits.filter((habit) => habit.frequency === "daily");

  for (let offset = 1; offset <= 14; offset += 1) {
    const date = addDays(todayDate, -offset);
    const completionRatio =
      HISTORY_COMPLETION_PATTERN[
        (offset - 1) % HISTORY_COMPLETION_PATTERN.length
      ] ?? 1;
    const completedHabits = Math.max(
      1,
      Math.round(dailyHabits.length * completionRatio)
    );
    const completedAt = `${date}T21:00:00.000Z`;

    repository.history.ensureStatusRowsForDate(date);
    for (const [index, habit] of dailyHabits.entries()) {
      const completedCount = index < completedHabits ? habit.targetCount : 0;
      repository.history.setHabitProgress(date, habit.id, completedCount);
    }
    repository.history.saveDailySummary({
      allCompleted: completedHabits === dailyHabits.length,
      completedAt: completedHabits === dailyHabits.length ? completedAt : null,
      date,
      dayStatus: null,
      freezeUsed: completionRatio < 0.7,
      streakCountAfterDay: completionRatio >= 0.7 ? 6 - (offset % 3) : 0,
    });

    if (offset <= 7) {
      repository.focusSessions.insertSession({
        completedAt: `${date}T10:30:00.000Z`,
        completedDate: date,
        durationSeconds: (offset % 3 === 0 ? 45 : 30) * 60,
        entryKind: "completed",
        startedAt: `${date}T10:00:00.000Z`,
        timerSessionId: `marketing-history-${date}`,
      });
    }
  }
}

export function seedMarketingScreenshotData({
  repository,
  service,
}: {
  repository: SqliteAppRepository;
  service: ApplicationService;
}): void {
  if (!isScreenshotMode() || service.read({ type: "habit.list" }).length > 0) {
    return;
  }

  let todayState = service.read({ type: "today.get" });
  for (const { category, name, targetCount } of MARKETING_HABITS) {
    todayState = service.execute({
      payload: {
        category,
        frequency: "daily",
        name,
        selectedWeekdays: null,
        targetCount,
      },
      type: "habit.create",
    });
  }

  for (const { id, name } of todayState.habits) {
    const progress =
      MARKETING_HABITS.find((habit) => habit.name === name)?.progress ?? 0;
    repository.history.setHabitProgress(todayState.date, id, progress);
  }

  service.execute({
    payload: { frequency: "weekly", targetMinutes: 450 },
    type: "focusQuotaGoal.upsert",
  });
  seedMarketingHistory(repository, todayState.date, todayState.habits);
}

export async function captureMarketingScreenshot({
  app,
  log,
  window,
}: {
  app: App;
  log: Pick<Logger, "info">;
  window: BrowserWindow;
}): Promise<void> {
  const outputPath = process.env["ZUCCHINI_SCREENSHOT_OUTPUT_PATH"];

  if (!outputPath) {
    throw new Error("Missing ZUCCHINI_SCREENSHOT_OUTPUT_PATH.");
  }

  await waitForMainWindowLoad(window);
  const isReady = await window.webContents.executeJavaScript(
    SCREENSHOT_READY_SCRIPT,
    true
  );
  if (isReady !== true) {
    throw new Error(
      "Timed out waiting for marketing screenshot readiness marker."
    );
  }

  window.show();
  window.focus();
  const image = await window.webContents.capturePage();
  fs.mkdirSync(path.dirname(outputPath), { recursive: true });
  fs.writeFileSync(outputPath, image.toPNG());
  log.info("Captured marketing screenshot.", { outputPath });

  app.quit();
}

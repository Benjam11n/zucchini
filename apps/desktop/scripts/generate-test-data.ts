/**
 * Builds a demo database by replaying days through the real app service, so
 * streaks, summaries, and carryovers always match production behavior.
 *
 * Options: --output <path> --days <count> --overwrite
 */
import fs from "node:fs";
import path from "node:path";
import { parseArgs } from "node:util";

import { AppApplicationService } from "@/main/app/application-service";
import { SqliteAppRepository } from "@/main/infra/persistence/sqlite-app-repository";
import type { AppCommand } from "@/shared/contracts/ipc/app-command-registry";
import { systemClock } from "@/shared/domain/clock";
import { addDays, toDateKey } from "@/shared/domain/date-key";

type HabitSeed = Extract<AppCommand, { type: "habit.create" }>["payload"];

const HABITS: HabitSeed[] = [
  { category: "productivity", frequency: "daily", name: "Read 20 pages" },
  { category: "productivity", frequency: "daily", name: "Plan tomorrow" },
  { category: "nutrition", frequency: "daily", name: "Drink water" },
  { category: "nutrition", frequency: "daily", name: "Eat vegetables" },
  {
    category: "fitness",
    frequency: "daily",
    name: "Gym",
    selectedWeekdays: [1, 3, 5],
  },
  { category: "fitness", frequency: "daily", name: "Stretch" },
  { category: "fitness", frequency: "weekly", name: "Run", targetCount: 3 },
  {
    category: "productivity",
    frequency: "monthly",
    name: "Review budget",
    targetCount: 2,
  },
];

const { values: args } = parseArgs({
  options: {
    days: { default: "365", type: "string" },
    output: {
      default: "src/test/fixtures/db/zucchini-demo.db",
      type: "string",
    },
    overwrite: { default: false, type: "boolean" },
  },
});
const dayCount = Number(args.days);
if (!Number.isInteger(dayCount) || dayCount < 1) {
  throw new Error("--days must be a positive integer.");
}

const databasePath = path.resolve(args.output);
if (fs.existsSync(databasePath)) {
  if (!args.overwrite) {
    throw new Error(`${databasePath} exists. Pass --overwrite to replace it.`);
  }
  for (const suffix of ["", "-shm", "-wal"]) {
    fs.rmSync(`${databasePath}${suffix}`, { force: true });
  }
}

let today = addDays(toDateKey(new Date()), 1 - dayCount);
const clock = {
  ...systemClock,
  now: () => new Date(`${today}T09:00:00`),
  todayKey: () => today,
};
const repository = new SqliteAppRepository({ databasePath });
const service = new AppApplicationService(repository, clock);

// Deterministic pseudo-random values keep generated databases reproducible.
let seed = 1337;
function chance(probability: number): boolean {
  seed = (seed * 1_664_525 + 1_013_904_223) % 4_294_967_296;
  return seed / 4_294_967_296 < probability;
}

for (const payload of HABITS) {
  service.execute({ payload, type: "habit.create" });
}
for (const name of ["Tidy desk", "Put phone away"]) {
  service.execute({ payload: { name }, type: "windDown.createAction" });
}
service.execute({
  payload: { frequency: "weekly", targetMinutes: 300 },
  type: "focusQuotaGoal.upsert",
});

for (let day = 0; day < dayCount; day += 1) {
  const state = service.read({ type: "today.get" });

  for (const habit of state.habits) {
    if (habit.frequency === "daily" && chance(0.9)) {
      service.execute({ payload: { habitId: habit.id }, type: "habit.toggle" });
    } else if (habit.frequency !== "daily" && chance(0.3)) {
      service.execute({
        payload: { habitId: habit.id },
        type: "habit.incrementProgress",
      });
    }
  }
  for (const carryover of state.habitCarryovers ?? []) {
    if (chance(0.8)) {
      service.execute({
        payload: { habitId: carryover.id, sourceDate: carryover.sourceDate },
        type: "today.toggleCarryover",
      });
    }
  }
  for (const action of state.windDown?.actions ?? []) {
    if (chance(0.7)) {
      service.execute({
        payload: { actionId: action.id },
        type: "windDown.toggleAction",
      });
    }
  }
  for (const hour of [9, 14]) {
    if (chance(0.6)) {
      const startedAt = new Date(`${today}T00:00:00`);
      startedAt.setHours(hour);
      service.execute({
        payload: {
          completedAt: new Date(
            startedAt.getTime() + 25 * 60_000
          ).toISOString(),
          completedDate: today,
          durationSeconds: 25 * 60,
          entryKind: "completed",
          startedAt: startedAt.toISOString(),
          timerSessionId: `demo-${today}-${hour}`,
        },
        type: "focusSession.record",
      });
    }
  }

  if (day < dayCount - 1) {
    today = addDays(today, 1);
  }
}

const { streak } = service.read({ type: "today.get" });
console.log(
  `Generated ${dayCount} days at ${databasePath} (best streak: ${streak.bestStreak}).`
);

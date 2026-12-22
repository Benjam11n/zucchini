/** UI memory only: everything that matters lives in SQLite. */
export const STORAGE_KEYS = {
  dismissedUpdate: "zucchini_dismissed_update",
  lastSeenWeeklyReview: "zucchini_last_seen_weekly_review",
  lastStreak: "zucchini_last_streak",
} as const;

export function clearZucchiniStorage(): void {
  for (const key of Object.values(STORAGE_KEYS)) {
    localStorage.removeItem(key);
  }
}

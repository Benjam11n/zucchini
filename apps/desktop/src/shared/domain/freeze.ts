/**
 * A freeze lets the user miss a day without breaking their streak. One is
 * awarded for every 7-day milestone, plus one more for every 30-day milestone.
 */
import { APP_CONFIG } from "@/shared/config/app-config";

export function awardedFreezeCountForStreak(streak: number): number {
  if (streak <= 0) {
    return 0;
  }

  const { monthlyStreakDays, weeklyStreakDays } =
    APP_CONFIG.streaks.freezeAwards;

  return (
    Number(streak % weeklyStreakDays === 0) +
    Number(streak % monthlyStreakDays === 0)
  );
}

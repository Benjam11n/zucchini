import { toDateKey } from "@/shared/domain/date-key";

function getTimeOnDay(time: string, dayOffset = 0): Date {
  const [hours = 0, minutes = 0] = time.split(":").map(Number);
  const date = new Date();
  date.setDate(date.getDate() + dayOffset);
  date.setHours(hours, minutes, 0, 0);
  return date;
}

/** `time` is a local "HH:MM" time. */
export function isPastTimeToday(time: string): boolean {
  return new Date() >= getTimeOnDay(time);
}

export function wasSentToday(sentAt: string | null): boolean {
  return (
    sentAt !== null && toDateKey(new Date(sentAt)) === toDateKey(new Date())
  );
}

/** Calls `onFire` every day at `time` until the returned function is called. */
export function scheduleDaily(time: string, onFire: () => void): () => void {
  let timer: ReturnType<typeof setTimeout>;

  function scheduleNext(): void {
    const next = getTimeOnDay(time, isPastTimeToday(time) ? 1 : 0);
    timer = setTimeout(() => {
      onFire();
      scheduleNext();
    }, next.getTime() - Date.now());
  }

  scheduleNext();
  return () => clearTimeout(timer);
}

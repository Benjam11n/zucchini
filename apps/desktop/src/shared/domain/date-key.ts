const DATE_KEY_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/u;

function readDateKey(dateKey: string): [number, number, number] {
  const match = DATE_KEY_PATTERN.exec(dateKey);
  if (!match) {
    throw new Error(`Invalid date key: ${dateKey}`);
  }

  return [Number(match[1]), Number(match[2]), Number(match[3])];
}

function getIsoDayOfWeek(date: Date): number {
  return (date.getDay() + 6) % 7;
}

export function parseDateKey(dateKey: string): Date {
  const [year, month, day] = readDateKey(dateKey);
  return new Date(year, month - 1, day);
}

export function toDateKey(date: Date): string {
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${date.getFullYear()}-${month}-${day}`;
}

function shiftDateKey(dateKey: string, update: (date: Date) => void): string {
  const date = parseDateKey(dateKey);
  update(date);
  return toDateKey(date);
}

export function toDateKeyInTimeZone(date: Date, timeZone: string): string {
  // The Swedish locale formats dates as YYYY-MM-DD.
  return date.toLocaleDateString("sv-SE", { timeZone });
}

export function getSystemTimeZone(): string {
  return Intl.DateTimeFormat().resolvedOptions().timeZone;
}

export function isValidDateKey(dateKey: string): boolean {
  try {
    return toDateKey(parseDateKey(dateKey)) === dateKey;
  } catch {
    return false;
  }
}

export function addDays(dateKey: string, days: number): string {
  return shiftDateKey(dateKey, (date) => date.setDate(date.getDate() + days));
}

export function addMonths(dateKey: string, months: number): string {
  return shiftDateKey(dateKey, (date) =>
    date.setMonth(date.getMonth() + months, 1)
  );
}

export function startOfMonth(dateKey: string): string {
  return shiftDateKey(dateKey, (date) => date.setDate(1));
}

export function endOfMonth(dateKey: string): string {
  return shiftDateKey(dateKey, (date) => date.setMonth(date.getMonth() + 1, 0));
}

export function startOfWeek(dateKey: string): string {
  return shiftDateKey(dateKey, (date) =>
    date.setDate(date.getDate() - date.getDay())
  );
}

export function endOfWeek(dateKey: string): string {
  return shiftDateKey(dateKey, (date) =>
    date.setDate(date.getDate() + 6 - date.getDay())
  );
}

export function startOfIsoWeek(dateKey: string): string {
  return shiftDateKey(dateKey, (date) =>
    date.setDate(date.getDate() - getIsoDayOfWeek(date))
  );
}

export function endOfIsoWeek(dateKey: string): string {
  return addDays(startOfIsoWeek(dateKey), 6);
}

export function isMonday(dateKey: string): boolean {
  return getIsoDayOfWeek(parseDateKey(dateKey)) === 0;
}

export function getPreviousCompletedIsoWeek(todayKey: string): {
  weekEnd: string;
  weekStart: string;
} {
  const previousDay = addDays(startOfIsoWeek(todayKey), -1);
  return {
    weekEnd: endOfIsoWeek(previousDay),
    weekStart: startOfIsoWeek(previousDay),
  };
}

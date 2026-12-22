import {
  getSystemTimeZone,
  toDateKeyInTimeZone,
} from "@/shared/domain/date-key";

export interface Clock {
  now: () => Date;
  todayKey: () => string;
  timezone: () => string;
}

export const systemClock: Clock = {
  now: () => new Date(),
  timezone: getSystemTimeZone,
  todayKey: () => toDateKeyInTimeZone(new Date(), getSystemTimeZone()),
};

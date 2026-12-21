import type { BodyType } from "./bodyTypes";

/** Monday first, the way most people think about their week. */
export const DAY_NAMES = [
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
  "Sunday",
] as const;

/** A regular trip, like to work or school, there and back on the days picked. */
export interface Drive {
  id: string;
  name: string;
  milesEachWay: number;
  /** Days of the week, 0 = Monday … 6 = Sunday. */
  days: number[];
}

/** Gas cars are refilled with about an eighth of a tank left. */
const USABLE_TANK = 7 / 8;
const DAYS_PER_MONTH = 365.25 / 12;

/**
 * Typical tank sizes by body type, in gallons, from common models (a Camry holds 14.5, a
 * RAV4 14.5, a Highlander 17.9, an F-150 23–36, an Odyssey 19.5). Only a starting point:
 * the real number is on the car's spec sheet.
 */
export const TYPICAL_TANK_GALLONS: Record<BodyType, number> = {
  sedan: 14,
  hatchback: 12,
  coupe: 14,
  convertible: 13,
  wagon: 16,
  suv: 17,
  minivan: 19,
  pickup: 24,
};
/** For a car saved without a type. */
export const DEFAULT_TANK_GALLONS = 15;

/** Miles driven on each day of the week, Monday first: there and back for every drive that day. */
export function milesByDay(drives: readonly Drive[]): number[] {
  const miles = [0, 0, 0, 0, 0, 0, 0];
  for (const drive of drives)
    for (const day of drive.days) miles[day] += drive.milesEachWay * 2;
  return miles;
}

export function weeklyMiles(drives: readonly Drive[]): number {
  return milesByDay(drives).reduce((sum, miles) => sum + miles, 0);
}

export interface FillUps {
  /** Days between fill-ups. */
  everyDays: number;
  perMonth: number;
  /** Miles on a tank, refilling with an eighth left. */
  rangeMiles: number;
  /** Gas for the week's drives, in dollars. */
  gasPerWeek: number;
}

/** How often a gas car needs filling for this much driving. Null with no driving. */
export function fillUps(
  weekly: number,
  mpg: number,
  tankGallons: number,
  gasPrice: number,
): FillUps | null {
  if (weekly <= 0) return null;
  const rangeMiles = tankGallons * mpg * USABLE_TANK;
  const everyDays = rangeMiles / (weekly / 7);
  return {
    everyDays,
    perMonth: DAYS_PER_MONTH / everyDays,
    rangeMiles: Math.round(rangeMiles),
    gasPerWeek: Math.round((weekly / mpg) * gasPrice),
  };
}

export interface ElectricWeek {
  /** True when the battery never runs out over a repeating week. */
  enough: boolean;
  /** The fewest miles left at the end of any day's driving, before charging. */
  lowestMiles: number;
  /** The day that happens (0 = Monday). */
  lowestDay: number;
  /** The first day the battery would run out, when it isn't enough. */
  runsOutOn?: number;
  /** How many miles short that day. */
  shortBy?: number;
}

/**
 * Whether an electric car's range gets through the week. It starts full, drives each day's
 * miles, and charges back to full overnight on the charging days. Three weeks are run so a
 * shortfall that builds up over the week shows; the answer is from the weeks after the first.
 */
export function electricWeek(
  dailyMiles: readonly number[],
  chargeDays: readonly number[],
  rangeMiles: number,
): ElectricWeek {
  let battery = rangeMiles;
  let lowestMiles = rangeMiles;
  let lowestDay = 0;
  for (let week = 0; week < 3; week++)
    for (let day = 0; day < 7; day++) {
      battery -= dailyMiles[day];
      if (battery < 0)
        return {
          enough: false,
          lowestMiles: Math.round(battery),
          lowestDay: day,
          runsOutOn: day,
          shortBy: Math.round(-battery),
        };
      if (week > 0 && battery < lowestMiles) {
        lowestMiles = battery;
        lowestDay = day;
      }
      if (chargeDays.includes(day)) battery = rangeMiles;
    }
  return { enough: true, lowestMiles: Math.round(lowestMiles), lowestDay };
}

/** "every 12 days", or "every day" for a day and a half or less. */
export function describeEvery(days: number): string {
  return days < 1.5 ? "every day" : `every ${Math.round(days)} days`;
}

/** "about 2½ times a month", or "about once a month". */
export function describePerMonth(perMonth: number): string {
  const halves = Math.round(perMonth * 2) / 2;
  if (halves < 1) return "less than once a month";
  if (halves === 1) return "about once a month";
  const whole = Math.floor(halves);
  return `about ${whole}${halves % 1 ? "½" : ""} times a month`;
}

const DRIVES_KEY = "carpick.drives";
const CHARGE_DAYS_KEY = "carpick.charge-days";
const MAX_DRIVES = 12;

export function loadDrives(): Drive[] {
  try {
    const parsed: unknown = JSON.parse(
      localStorage.getItem(DRIVES_KEY) ?? "[]",
    );
    return Array.isArray(parsed)
      ? parsed.filter(isDrive).slice(0, MAX_DRIVES)
      : [];
  } catch {
    return [];
  }
}

export function saveDrives(drives: readonly Drive[]): boolean {
  try {
    localStorage.setItem(DRIVES_KEY, JSON.stringify(drives));
    return true;
  } catch {
    return false;
  }
}

/** The days an electric car can charge, every day until the user picks. */
export function loadChargeDays(): number[] {
  try {
    const parsed: unknown = JSON.parse(
      localStorage.getItem(CHARGE_DAYS_KEY) ?? "null",
    );
    return isDayList(parsed) ? parsed : [0, 1, 2, 3, 4, 5, 6];
  } catch {
    return [0, 1, 2, 3, 4, 5, 6];
  }
}

export function saveChargeDays(days: readonly number[]): boolean {
  try {
    localStorage.setItem(CHARGE_DAYS_KEY, JSON.stringify(days));
    return true;
  } catch {
    return false;
  }
}

function isDayList(value: unknown): value is number[] {
  return (
    Array.isArray(value) &&
    value.every((day) => Number.isInteger(day) && day >= 0 && day <= 6)
  );
}

function isDrive(value: unknown): value is Drive {
  if (typeof value !== "object" || value === null) return false;
  const v = value as Record<string, unknown>;
  return (
    typeof v.id === "string" &&
    typeof v.name === "string" &&
    v.name.length <= 40 &&
    typeof v.milesEachWay === "number" &&
    Number.isFinite(v.milesEachWay) &&
    v.milesEachWay >= 0 &&
    v.milesEachWay <= 1000 &&
    isDayList(v.days)
  );
}

/** A tank size or range the user typed: a positive number in a sensible range, or null. */
export function parsePositive(text: string, max: number): number | null {
  const cleaned = text.replace(/[,\s]/g, "");
  const value = Number(cleaned);
  return /^\d+(\.\d+)?$/.test(cleaned) && value > 0 && value <= max
    ? value
    : null;
}

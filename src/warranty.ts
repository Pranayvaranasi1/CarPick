/** A saved car's warranty: it ends on a date or at a mileage, whichever comes first. */
export interface Warranty {
  /** The day coverage ends (YYYY-MM-DD). */
  endDate: string;
  /** The odometer reading where coverage ends. */
  mileLimit: number;
}

/** The US average, about 12,000 miles a year (FHWA); the user can change it. */
export const DEFAULT_YEARLY_MILES = 12000;
const YEARLY_MILES_KEY = "carpick.yearly-miles";
const DAYS_PER_YEAR = 365.25;
const DAY_MS = 24 * 60 * 60 * 1000;

export type WarrantyOutlook =
  | {
      kind: "ended";
      /** What ran out: the date, the miles, or both. */
      because: "date" | "miles" | "both";
    }
  | {
      kind: "active";
      /** Which limit ends coverage first. */
      firstLimit: "date" | "miles";
      /** When coverage ends: the end date, or the day the car reaches the mileage limit. */
      until: Date;
      /** Months from today until then, to the nearest month. */
      monthsLeft: number;
      milesLeft: number;
      /** The car's miles on the end date, when the date ends coverage first. */
      milesOnEndDate?: number;
    };

/**
 * How long a warranty would last for this driver: the miles left run out after
 * milesLeft ÷ yearlyMiles years, and coverage ends at that or the end date,
 * whichever is sooner.
 */
export function warrantyOutlook(
  warranty: Warranty,
  currentMiles: number,
  yearlyMiles: number,
  today: Date,
): WarrantyOutlook {
  const endDate = parseDay(warranty.endDate)!;
  const start = startOfDay(today);
  const dateEnded = endDate <= start;
  const milesEnded = currentMiles >= warranty.mileLimit;
  if (dateEnded || milesEnded)
    return {
      kind: "ended",
      because: dateEnded && milesEnded ? "both" : dateEnded ? "date" : "miles",
    };

  const milesLeft = warranty.mileLimit - currentMiles;
  const mileDate = new Date(
    start.getTime() + (milesLeft / yearlyMiles) * DAYS_PER_YEAR * DAY_MS,
  );
  const milesFirst = mileDate < endDate;
  const until = milesFirst ? mileDate : endDate;
  return {
    kind: "active",
    firstLimit: milesFirst ? "miles" : "date",
    until,
    monthsLeft: monthsBetween(start, until),
    milesLeft,
    ...(milesFirst
      ? {}
      : {
          // An estimate, so to the nearest 100 miles.
          milesOnEndDate:
            Math.round(
              (currentMiles +
                ((endDate.getTime() - start.getTime()) /
                  DAY_MS /
                  DAYS_PER_YEAR) *
                  yearlyMiles) /
                100,
            ) * 100,
        }),
  };
}

/** "2 years 1 month", "5 months", or "less than a month". */
export function describeMonths(months: number): string {
  if (months < 1) return "less than a month";
  const years = Math.floor(months / 12);
  const rest = months % 12;
  const parts: string[] = [];
  if (years > 0) parts.push(`${years} ${years === 1 ? "year" : "years"}`);
  if (rest > 0) parts.push(`${rest} ${rest === 1 ? "month" : "months"}`);
  return parts.join(" ");
}

/** Months from one day to a later one, to the nearest month (24 months 29 days is 25). */
function monthsBetween(from: Date, to: Date): number {
  const days = (to.getTime() - from.getTime()) / DAY_MS;
  return Math.max(0, Math.round(days / (DAYS_PER_YEAR / 12)));
}

/** A YYYY-MM-DD day at local midnight, or null if it isn't a real date. */
export function parseDay(text: string): Date | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(text);
  if (!match) return null;
  const [year, month, day] = match.slice(1).map(Number);
  const date = new Date(year, month - 1, day);
  return date.getFullYear() === year &&
    date.getMonth() === month - 1 &&
    date.getDate() === day
    ? date
    : null;
}

function startOfDay(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

/**
 * Checks the Warranty tab's boxes: a real end date and a mileage limit in miles.
 * Errors are by box, so each can be shown under its own field.
 */
export function parseWarranty(
  endDateText: string,
  mileLimitText: string,
):
  | { warranty: Warranty }
  | { errors: Partial<Record<"endDate" | "mileLimit", string>> } {
  const errors: Partial<Record<"endDate" | "mileLimit", string>> = {};
  if (parseDay(endDateText) === null)
    errors.endDate = "Pick the day the warranty ends.";
  const cleaned = mileLimitText.replace(/[,\s]/g, "").replace(/miles?$/i, "");
  const mileLimit = Number(cleaned);
  if (!/^\d+$/.test(cleaned) || mileLimit <= 0 || mileLimit > 1_000_000)
    errors.mileLimit = "Enter the mileage limit, like 60,000.";
  return Object.keys(errors).length > 0
    ? { errors }
    : { warranty: { endDate: endDateText, mileLimit } };
}

/** Checks the yearly miles box: a whole number of miles from 500 to 100,000. */
export function parseYearlyMiles(text: string): number | null {
  const cleaned = text.replace(/[,\s]/g, "");
  const miles = Number(cleaned);
  return /^\d+$/.test(cleaned) && miles >= 500 && miles <= 100_000
    ? miles
    : null;
}

/** How many miles a year the user drives, shared by every car, kept between visits. */
export function loadYearlyMiles(): number {
  try {
    return (
      parseYearlyMiles(localStorage.getItem(YEARLY_MILES_KEY) ?? "") ??
      DEFAULT_YEARLY_MILES
    );
  } catch {
    return DEFAULT_YEARLY_MILES;
  }
}

export function saveYearlyMiles(miles: number): boolean {
  try {
    localStorage.setItem(YEARLY_MILES_KEY, String(miles));
    return true;
  } catch {
    return false;
  }
}

/** A well-formed saved warranty, so edited storage can't break the Warranty tab. */
export function isWarranty(value: unknown): value is Warranty {
  if (typeof value !== "object" || value === null) return false;
  const v = value as Record<string, unknown>;
  return (
    typeof v.endDate === "string" &&
    parseDay(v.endDate) !== null &&
    typeof v.mileLimit === "number" &&
    Number.isFinite(v.mileLimit) &&
    v.mileLimit > 0
  );
}

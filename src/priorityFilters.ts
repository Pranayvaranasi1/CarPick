import type { Listing, MarketScore } from "./listing";

/** The priorities scored 1–10 against real listings: price and mileage. */
export type ScoredPriority = "price" | "mileage";
export const SCORED_PRIORITIES: ScoredPriority[] = ["price", "mileage"];

/**
 * A car's 1–10 score for price and mileage against real listings near it, and how many
 * listings each is based on. A score is undefined until looked up; its score is null when
 * too few listings were found.
 */
export type PriorityRatings = Record<ScoredPriority, MarketScore | undefined>;

/** A scored priority's filter: off, or show only cars scored at least `min`. */
export interface PriorityFilter {
  on: boolean;
  min: number;
}

/** The years to show, both included; null for no limit on that end. */
export interface YearRange {
  from: number | null;
  to: number | null;
}

export interface PriorityFilters {
  price: PriorityFilter;
  mileage: PriorityFilter;
  year: YearRange;
}

export const MIN_RATING = 1;
export const MAX_RATING = 10;

/** Every priority off, with its slider in the middle, ready to turn on; any year. */
export const DEFAULT_PRIORITY_FILTERS: PriorityFilters = {
  price: { on: false, min: 5 },
  mileage: { on: false, min: 5 },
  year: { from: null, to: null },
};

/** Each car's price and mileage scores against real listings near it, as last looked up. */
export function priorityRatings(
  listings: readonly Listing[],
): Map<string, PriorityRatings> {
  return new Map(
    listings.map((listing) => [
      listing.id,
      {
        price: listing.marketScores?.price,
        mileage: listing.marketScores?.mileage,
      },
    ]),
  );
}

/**
 * The cars scored at least the slider's number on each priority that's on, and from a year
 * in the range (both ends included). A car with no score for one (not looked up yet, or too
 * few listings) is left out while that priority is on.
 */
export function filterByPriorities(
  listings: readonly Listing[],
  ratings: ReadonlyMap<string, PriorityRatings>,
  filters: PriorityFilters,
): Listing[] {
  const { from, to } = filters.year;
  return listings.filter((listing) => {
    const rating = ratings.get(listing.id);
    const scoresReach = SCORED_PRIORITIES.every((priority) => {
      if (!filters[priority].on) return true;
      const score = rating?.[priority]?.score;
      return typeof score === "number" && score >= filters[priority].min;
    });
    return (
      scoresReach &&
      (from === null || listing.year >= from) &&
      (to === null || listing.year <= to)
    );
  });
}

/** True when at least one priority is narrowing the cars. */
export function anyPriorityOn(filters: PriorityFilters): boolean {
  return (
    SCORED_PRIORITIES.some((priority) => filters[priority].on) ||
    filters.year.from !== null ||
    filters.year.to !== null
  );
}

/**
 * What to say when Your priorities hide every car. Without dealer listings (the hosted site
 * until its backend exists) no car can get a price or mileage score, so lowering the slider
 * can't help: say why, and what does.
 */
export function prioritiesHideAllMessage(
  filters: PriorityFilters,
  /** Why the market scores are missing ("Live dealer listings are coming soon."), if they are. */
  scoresMissing: string | undefined,
): string {
  if (
    scoresMissing !== undefined &&
    SCORED_PRIORITIES.some((name) => filters[name].on)
  )
    return `${scoresMissing} Price and mileage scores come from them, so turn off the Price and Mileage priorities to see your cars.`;
  return "No saved cars reach the numbers in Your priorities. Lower a slider or turn one off.";
}

/**
 * The range after picking one end. Picking a From alone means that one year, so To follows
 * it; an end that would leave the range backwards moves to match the one just picked.
 */
export function pickYear(
  range: YearRange,
  end: "from" | "to",
  year: number | null,
): YearRange {
  const next = { ...range, [end]: year };
  if (end === "from" && year !== null && (range.to === null || range.to < year))
    next.to = year;
  if (end === "to" && year !== null && range.from !== null && range.from > year)
    next.from = year;
  return next;
}

/** "2019", "2019–2023", "2019 or newer", "2023 or older", or "Any year". */
export function yearRangeLabel({ from, to }: YearRange): string {
  if (from !== null && to !== null)
    return from === to ? String(from) : `${from}–${to}`;
  if (from !== null) return `${from} or newer`;
  if (to !== null) return `${to} or older`;
  return "Any year";
}

const STORAGE_KEY = "carpick.priority-filters";

/** The saved switches, numbers and years, or the defaults for any missing or invalid. */
export function loadPriorityFilters(): PriorityFilters {
  try {
    const parsed: unknown = JSON.parse(
      localStorage.getItem(STORAGE_KEY) ?? "{}",
    );
    const stored =
      typeof parsed === "object" && parsed !== null
        ? (parsed as Record<string, unknown>)
        : {};
    const pick = (priority: ScoredPriority): PriorityFilter => {
      const value = stored[priority] as Partial<PriorityFilter> | undefined;
      const min = value?.min;
      return typeof value?.on === "boolean" &&
        typeof min === "number" &&
        Number.isInteger(min) &&
        min >= MIN_RATING &&
        min <= MAX_RATING
        ? { on: value.on, min }
        : { ...DEFAULT_PRIORITY_FILTERS[priority] };
    };
    const year = stored.year as Partial<YearRange> | undefined;
    const isYear = (value: unknown): value is number | null =>
      value === null ||
      (typeof value === "number" &&
        Number.isInteger(value) &&
        value >= 1900 &&
        value <= 2100);
    return {
      price: pick("price"),
      mileage: pick("mileage"),
      year:
        isYear(year?.from) &&
        isYear(year?.to) &&
        (year.from === null || year.to === null || year.from <= year.to)
          ? { from: year.from, to: year.to }
          : { ...DEFAULT_PRIORITY_FILTERS.year },
    };
  } catch {
    return structuredClone(DEFAULT_PRIORITY_FILTERS);
  }
}

/** Saves the switches, numbers and years; failing to save only means they reset next visit. */
export function savePriorityFilters(filters: PriorityFilters): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(filters));
  } catch {
    // Private browsing can refuse storage; the filters still work for this visit.
  }
}

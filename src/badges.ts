import type { Listing } from "./listing";

export type BadgeKind = "price" | "miles" | "newest" | "low-use" | "high-use";

export interface Badge {
  kind: BadgeKind;
  label: string;
  /** A longer explanation, shown when hovering the badge. */
  detail?: string;
}

// US drivers average roughly 13,500 miles a year (FHWA), so well under that is notable.
export const LOW_MILES_PER_YEAR = 10_000;
/** Well above the ~13,500 a year average: a sign of hard use, so it gets a warning. */
export const HIGH_MILES_PER_YEAR = 15_000;

/** Average miles driven per year of the car's life, counting a brand-new model year as one year. */
export function milesPerYear(listing: Listing, currentYear: number): number {
  const age = Math.max(1, currentYear - listing.year);
  return Math.round(listing.mileage / age);
}

/**
 * Listing-site style highlights for each car, judged against the other saved cars.
 * A "best" badge is only given when the cars actually differ, so two same-year cars
 * aren't both labeled "Newest". Returns badges keyed by listing id.
 */
export function badgesFor(
  listings: Listing[],
  currentYear: number,
): Map<string, Badge[]> {
  const badges = new Map<string, Badge[]>(
    listings.map((listing) => [listing.id, []]),
  );
  if (listings.length >= 2) {
    awardBest(listings, badges, (l) => l.price, "lower", {
      kind: "price",
      label: "Lowest price",
    });
    awardBest(listings, badges, (l) => l.mileage, "lower", {
      kind: "miles",
      label: "Lowest miles",
    });
    awardBest(listings, badges, (l) => l.year, "higher", {
      kind: "newest",
      label: "Newest",
    });
  }
  for (const listing of listings) {
    const perYear = milesPerYear(listing, currentYear);
    if (perYear < LOW_MILES_PER_YEAR)
      badges.get(listing.id)!.push({ kind: "low-use", label: "Low miles/yr" });
    else if (perYear > HIGH_MILES_PER_YEAR)
      badges.get(listing.id)!.push({
        kind: "high-use",
        label: `High miles: ${perYear.toLocaleString("en-US")}/yr`,
        detail: `Driven about ${perYear.toLocaleString("en-US")} miles a year. US drivers average about 13,500 (Federal Highway Administration), so this car has seen heavier use than most.`,
      });
  }
  return badges;
}

function awardBest(
  listings: Listing[],
  badges: Map<string, Badge[]>,
  value: (listing: Listing) => number,
  better: "lower" | "higher",
  badge: Badge,
): void {
  const values = listings.map(value);
  const min = Math.min(...values);
  const max = Math.max(...values);
  if (min === max) return;
  const best = better === "lower" ? min : max;
  for (const listing of listings)
    if (value(listing) === best) badges.get(listing.id)!.push(badge);
}

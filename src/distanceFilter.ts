import type { CarLocation, Listing } from "./listing";
import { isCarLocation } from "./listingStore";
import { distanceMiles } from "./localDeals";

/** The distances the shortlist can be narrowed to, in miles. */
export const DISTANCE_CHOICES = [5, 15, 30, 50, 100] as const;

/** How far from home the user is willing to go for a car, and where home is. */
export interface SearchArea {
  /** Null shows cars at any distance. */
  miles: number | null;
  /** The user's ZIP code, found on the map. */
  home?: CarLocation;
}

/**
 * The cars for sale within a distance of home. Cars saved without a location can't be
 * placed, so they're left out and counted, letting the page say why they're missing.
 */
export function filterByDistance(
  listings: Listing[],
  home: CarLocation,
  maxMiles: number,
): { nearby: Listing[]; withoutLocation: number } {
  return {
    nearby: listings.filter(
      (listing) =>
        listing.location !== undefined &&
        distanceMiles(home, listing.location) <= maxMiles,
    ),
    withoutLocation: listings.filter(
      (listing) => listing.location === undefined,
    ).length,
  };
}

const STORAGE_KEY = "used-car-compare.search-area";

/** The distance and ZIP picked last time, so the shortlist opens the same way. */
export function loadSearchArea(): SearchArea {
  try {
    const parsed: unknown = JSON.parse(
      localStorage.getItem(STORAGE_KEY) ?? "null",
    );
    if (typeof parsed !== "object" || parsed === null) return { miles: null };
    const { miles, home } = parsed as Record<string, unknown>;
    return {
      miles: DISTANCE_CHOICES.some((choice) => choice === miles)
        ? (miles as number)
        : null,
      home: isCarLocation(home) ? home : undefined,
    };
  } catch {
    return { miles: null };
  }
}

/** Remembers the search area; failing to save only means it starts blank next time. */
export function saveSearchArea(area: SearchArea): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(area));
  } catch {
    // Private browsing can refuse storage; the filter still works for this visit.
  }
}

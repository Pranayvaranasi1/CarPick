import type { Listing } from "./listing";
import { scoreListings, type FactorPoints, type Weights } from "./score";

export type DealRating = "great" | "good" | "fair" | "poor";

export interface Deal {
  rating: DealRating;
  label: string;
  score: number;
  breakdown: FactorPoints[];
}

const GREAT_DEAL_SCORE = 80;
const GOOD_DEAL_SCORE = 50;
const FAIR_DEAL_SCORE = 25;

/**
 * Rates every saved car against the others using the user's sliders, the way listing
 * sites label "great" or "fair" deals. Returns null when there's nothing to compare
 * against (fewer than two cars) or every slider is at 0.
 */
export function dealRatings(
  listings: Listing[],
  weights: Weights,
): Map<string, Deal> | null {
  if (listings.length < 2) return null;
  const scored = scoreListings(listings, weights);
  if (scored === null) return null;
  return new Map(
    scored.map(({ listing, score, breakdown }) => [
      listing.id,
      { ...dealForScore(score), breakdown },
    ]),
  );
}

/** Great from 80, good from 50, fair from 25, poor below that. */
export function dealForScore(score: number): Omit<Deal, "breakdown"> {
  if (score >= GREAT_DEAL_SCORE)
    return { rating: "great", label: "Great deal", score };
  if (score >= GOOD_DEAL_SCORE)
    return { rating: "good", label: "Good deal", score };
  if (score >= FAIR_DEAL_SCORE)
    return { rating: "fair", label: "Fair deal", score };
  return { rating: "poor", label: "Poor deal", score };
}

export type SortOrder = "best" | "price" | "mileage" | "newest";

/** Orders saved cars for display, keeping the saved order among ties. */
export function sortListings(
  listings: Listing[],
  order: SortOrder,
  deals: Map<string, Deal> | null,
): Listing[] {
  const sorted = [...listings];
  if (order === "price") sorted.sort((a, b) => a.price - b.price);
  else if (order === "mileage") sorted.sort((a, b) => a.mileage - b.mileage);
  else if (order === "newest") sorted.sort((a, b) => b.year - a.year);
  else if (deals)
    sorted.sort(
      (a, b) => (deals.get(b.id)?.score ?? 0) - (deals.get(a.id)?.score ?? 0),
    );
  return sorted;
}

/**
 * Keeps only cars whose deal rating is one of the chosen ones. Choosing nothing, or
 * having no ratings yet, shows every car.
 */
export function filterByDeal(
  listings: Listing[],
  deals: Map<string, Deal> | null,
  ratings: ReadonlySet<DealRating>,
): Listing[] {
  if (deals === null || ratings.size === 0) return listings;
  return listings.filter((listing) => {
    const deal = deals.get(listing.id);
    return deal !== undefined && ratings.has(deal.rating);
  });
}

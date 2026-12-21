import type { Deal } from "./dealRating";
import type { Listing } from "./listing";

export interface ShortlistStats {
  count: number;
  lowestPrice: number;
  highestPrice: number;
  averageMileage: number;
  /** The highest-scoring car, or null until there are deal ratings to go on. */
  topPick: { listing: Listing; score: number } | null;
}

/** The headline numbers for the dashboard, or null when nothing is saved. */
export function shortlistStats(
  listings: Listing[],
  deals: Map<string, Deal> | null,
): ShortlistStats | null {
  if (listings.length === 0) return null;
  const prices = listings.map((listing) => listing.price);
  const totalMileage = listings.reduce((sum, l) => sum + l.mileage, 0);

  let topPick: ShortlistStats["topPick"] = null;
  if (deals)
    for (const listing of listings) {
      const score = deals.get(listing.id)?.score;
      if (score !== undefined && (topPick === null || score > topPick.score))
        topPick = { listing, score };
    }

  return {
    count: listings.length,
    lowestPrice: Math.min(...prices),
    highestPrice: Math.max(...prices),
    averageMileage: Math.round(totalMileage / listings.length),
    topPick,
  };
}

import type { Listing } from "./listing";

/** Spots this close (about 10 meters) count as the same place. */
const SAME_SPOT_DECIMALS = 4;

/**
 * Each placed car's position in the stack of pins at its spot: 0 for the first car
 * there, 1 for the next, and so on, so cars in the same place don't hide each other.
 */
export function stackPositions(listings: Listing[]): Map<string, number> {
  const carsAtSpot = new Map<string, number>();
  const positions = new Map<string, number>();
  for (const listing of listings) {
    if (listing.location === undefined) continue;
    const spot = `${listing.location.lat.toFixed(SAME_SPOT_DECIMALS)},${listing.location.lon.toFixed(SAME_SPOT_DECIMALS)}`;
    const position = carsAtSpot.get(spot) ?? 0;
    positions.set(listing.id, position);
    carsAtSpot.set(spot, position + 1);
  }
  return positions;
}

import type { Listing } from "./listing";

/**
 * True when every word typed appears in the car's year, make, model or location,
 * ignoring case, so "civic lafayette" and "2018 honda" both work. A blank search
 * matches every car.
 */
export function matchesSearch(listing: Listing, query: string): boolean {
  const searchable =
    `${listing.title} ${listing.location?.label ?? ""}`.toLowerCase();
  return query
    .toLowerCase()
    .split(/\s+/)
    .filter((word) => word !== "")
    .every((word) => searchable.includes(word));
}

export function filterBySearch(listings: Listing[], query: string): Listing[] {
  return listings.filter((listing) => matchesSearch(listing, query));
}

import type { Listing } from "./listing";

/** The listings without the one with this id. */
export function withoutListing(listings: Listing[], id: string): Listing[] {
  return listings.filter((listing) => listing.id !== id);
}

/** Puts a removed listing back where it was, so Undo restores the original order. */
export function restoreListing(
  listings: Listing[],
  listing: Listing,
  index: number,
): Listing[] {
  if (listings.some((existing) => existing.id === listing.id)) return listings;
  const position = Math.min(Math.max(index, 0), listings.length);
  return [...listings.slice(0, position), listing, ...listings.slice(position)];
}

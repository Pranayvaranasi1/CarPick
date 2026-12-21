import type { BodyType } from "./bodyTypes";
import type { Listing } from "./listing";

/** The Type, Price and Miles choices in the shortlist's filter bar; null means any. */
export interface CarFilters {
  type: BodyType | null;
  maxPrice: number | null;
  maxMileage: number | null;
}

export const NO_FILTERS: CarFilters = {
  type: null,
  maxPrice: null,
  maxMileage: null,
};

/** The "Under $…" choices in the Price filter. */
export const PRICE_LIMITS = [10000, 15000, 20000, 25000, 30000, 40000, 50000];
/** The "Under … miles" choices in the Miles filter. */
export const MILEAGE_LIMITS = [25000, 50000, 75000, 100000, 150000];

/**
 * The cars that fit the filter bar. A car saved without a type can't be said to be an SUV
 * or a sedan, so it's left out once a type is picked.
 */
export function filterByDetails(
  listings: Listing[],
  filters: CarFilters,
): Listing[] {
  return listings.filter(
    (listing) =>
      (filters.type === null || listing.bodyType === filters.type) &&
      (filters.maxPrice === null || listing.price <= filters.maxPrice) &&
      (filters.maxMileage === null || listing.mileage <= filters.maxMileage),
  );
}

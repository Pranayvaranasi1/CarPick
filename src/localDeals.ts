import type { CarLocation, Listing } from "./listing";

/** How far away a saved car can be and still count as "in the area". */
export const NEARBY_MILES = 50;
/** How many model years apart two cars of the same model can be and still count as similar. */
export const SIMILAR_YEARS = 2;

const EARTH_RADIUS_MILES = 3958.8;

export interface Comparable {
  listing: Listing;
  miles: number;
}

/** How a car's price compares with the similar cars saved near it. */
export interface LocalComparison {
  /** This car's price minus the average: negative means cheaper than similar cars. */
  difference: number;
  /** The difference as a share of the average price: -11 means 11% cheaper. */
  percent: number;
  average: number;
  /** The similar cars' average mileage, since a cheaper car often has more miles. */
  averageMileage: number;
  /** The similar nearby cars, closest first. */
  comparables: Comparable[];
}

/** Straight-line distance between two places, in miles. */
export function distanceMiles(a: CarLocation, b: CarLocation): number {
  const toRadians = (degrees: number) => (degrees * Math.PI) / 180;
  const dLat = toRadians(b.lat - a.lat);
  const dLon = toRadians(b.lon - a.lon);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRadians(a.lat)) *
      Math.cos(toRadians(b.lat)) *
      Math.sin(dLon / 2) ** 2;
  return 2 * EARTH_RADIUS_MILES * Math.asin(Math.sqrt(h));
}

/**
 * Compares a car's price with the other saved cars of the same make and model,
 * within two model years and 50 miles. Null when the car has no location, since
 * "in the area" means nothing without one. An empty comparables list means
 * nothing similar is saved nearby yet.
 */
export function localComparison(
  car: Listing,
  listings: Listing[],
): LocalComparison | null {
  const here = car.location;
  if (here === undefined) return null;
  const comparables = listings
    .filter(
      (other) =>
        other.id !== car.id &&
        sameName(other.make, car.make) &&
        sameName(other.model, car.model) &&
        Math.abs(other.year - car.year) <= SIMILAR_YEARS,
    )
    .flatMap((other) =>
      other.location === undefined
        ? []
        : [{ listing: other, miles: distanceMiles(here, other.location) }],
    )
    .filter((comparable) => comparable.miles <= NEARBY_MILES)
    .sort((a, b) => a.miles - b.miles);
  if (comparables.length === 0)
    return {
      difference: 0,
      percent: 0,
      average: 0,
      averageMileage: 0,
      comparables,
    };
  const averageOf = (value: (listing: Listing) => number) =>
    comparables.reduce((sum, { listing }) => sum + value(listing), 0) /
    comparables.length;
  const average = averageOf((listing) => listing.price);
  const difference = car.price - average;
  return {
    difference,
    percent: (100 * difference) / average,
    average,
    averageMileage: averageOf((listing) => listing.mileage),
    comparables,
  };
}

/** Typed makes and models ("honda" vs "Honda") should still match. */
function sameName(a: string, b: string): boolean {
  return a.localeCompare(b, "en", { sensitivity: "base" }) === 0;
}

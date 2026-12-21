import type { Listing } from "./listing";

/** How much each factor matters to the user, from 0 (ignore it) to 10. */
export interface Weights {
  price: number;
  mileage: number;
  year: number;
}

export const MAX_WEIGHT = 10;

// Price starts highest because it matters most to the user; at these
// defaults price alone outweighs mileage and year together.
export const DEFAULT_WEIGHTS: Weights = { price: 8, mileage: 3, year: 3 };

/** The points one factor earned for a car, out of the most that factor can give. */
export interface FactorPoints {
  factor: keyof Weights;
  points: number;
  max: number;
}

export interface ScoredListing {
  listing: Listing;
  /** 0 to 100: the sum of the breakdown's points. */
  score: number;
  /** One entry per factor whose slider is above 0, in price, mileage, year order. */
  breakdown: FactorPoints[];
  /** 1 is best; cars with the same score share a rank. */
  rank: number;
}

interface Factor {
  weight: keyof Weights;
  value: (listing: Listing) => number;
  better: "lower" | "higher";
}

const FACTORS: Factor[] = [
  { weight: "price", value: (listing) => listing.price, better: "lower" },
  { weight: "mileage", value: (listing) => listing.mileage, better: "lower" },
  { weight: "year", value: (listing) => listing.year, better: "higher" },
];

/**
 * Scores each car against the others being compared. The sliders split 100 points
 * between the factors; for each factor the best car gets all of its points, the worst
 * gets none, and cars in between get a share. Returns the cars best first, or null if
 * every weight is 0 (nothing to score on).
 */
export function scoreListings(
  listings: Listing[],
  weights: Weights,
): ScoredListing[] | null {
  const totalWeight = FACTORS.reduce((sum, f) => sum + weights[f.weight], 0);
  if (totalWeight === 0) return null;

  const maxPoints = splitHundred(FACTORS.map((f) => weights[f.weight]));
  const shareOfPoints = FACTORS.map((factor) => {
    const values = listings.map(factor.value);
    return values.map((value) => relativePoints(value, values, factor.better));
  });

  const scored = listings.map((listing, i) => {
    const breakdown = FACTORS.map((factor, f) => ({
      factor: factor.weight,
      points: Math.round(maxPoints[f] * shareOfPoints[f][i]),
      max: maxPoints[f],
    })).filter((entry) => entry.max > 0);
    const score = breakdown.reduce((sum, entry) => sum + entry.points, 0);
    return { listing, score, breakdown };
  });

  // Rank by the rounded score so two cars shown as "50" never get different ranks.
  scored.sort((a, b) => b.score - a.score);
  return scored.map((entry) => ({
    ...entry,
    rank: 1 + scored.filter((other) => other.score > entry.score).length,
  }));
}

/**
 * Splits 100 whole points in proportion to the weights. Rounding down leaves a point or
 * two over; they go to the heaviest factor first, so equal sliders always get equal
 * shares and the parts still add up to exactly 100.
 */
function splitHundred(weights: number[]): number[] {
  const total = weights.reduce((sum, weight) => sum + weight, 0);
  const exact = weights.map((weight) => (100 * weight) / total);
  const parts = exact.map(Math.floor);
  let leftover = 100 - parts.reduce((sum, part) => sum + part, 0);
  const heaviestFirst = weights
    .map((weight, i) => ({ i, weight }))
    .sort((a, b) => b.weight - a.weight);
  for (const { i } of heaviestFirst) {
    if (leftover === 0) break;
    parts[i]++;
    leftover--;
  }
  return parts;
}

/** 1 for the best value, 0 for the worst, in between proportionally; 1 for everyone if all are equal. */
function relativePoints(
  value: number,
  values: number[],
  better: "lower" | "higher",
): number {
  const min = Math.min(...values);
  const max = Math.max(...values);
  if (max === min) return 1;
  return better === "lower"
    ? (max - value) / (max - min)
    : (value - min) / (max - min);
}

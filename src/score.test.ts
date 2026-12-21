import { describe, expect, it } from "vitest";
import { Listing } from "./listing";
import {
  DEFAULT_WEIGHTS,
  MAX_WEIGHT,
  scoreListings,
  type ScoredListing,
  type Weights,
} from "./score";

// The student's own check: A is cheap but old and high-mileage; B is the opposite.
const carA = new Listing("a", "Honda", "Civic", 2014, 10000, 120000);
const carB = new Listing("b", "Toyota", "Corolla", 2020, 16000, 40000);

function winner(weights: Weights): string {
  const scored = scoreListings([carA, carB], weights)!;
  expect(scored[0].score).toBeGreaterThan(scored[1].score);
  return scored[0].listing.id;
}

function scoreOf(scored: ScoredListing[], id: string): number {
  return scored.find((entry) => entry.listing.id === id)!.score;
}

describe("scoreListings", () => {
  it("picks the cheap car when the price slider is maxed", () => {
    expect(winner({ ...DEFAULT_WEIGHTS, price: MAX_WEIGHT })).toBe("a");
    expect(winner({ price: MAX_WEIGHT, mileage: 0, year: 0 })).toBe("a");
  });

  it("picks the low-mileage car when the mileage slider is maxed", () => {
    expect(winner({ ...DEFAULT_WEIGHTS, mileage: MAX_WEIGHT })).toBe("b");
  });

  it("picks the car that is better on 2 of 3 when all sliders are equal", () => {
    expect(winner({ price: 5, mileage: 5, year: 5 })).toBe("b");
  });

  it("favors price at the default sliders", () => {
    expect(winner(DEFAULT_WEIGHTS)).toBe("a");
  });

  it("keeps every score between 0 and 100 for any slider setting", () => {
    const middle = new Listing("m", "Mazda", "3", 2017, 13000, 80000);
    for (let price = 0; price <= MAX_WEIGHT; price++)
      for (let mileage = 0; mileage <= MAX_WEIGHT; mileage++)
        for (let year = 0; year <= MAX_WEIGHT; year++) {
          const scored = scoreListings([carA, carB, middle], {
            price,
            mileage,
            year,
          });
          for (const entry of scored ?? []) {
            expect(entry.score).toBeGreaterThanOrEqual(0);
            expect(entry.score).toBeLessThanOrEqual(100);
          }
        }
  });

  it("gives the middle car partial points", () => {
    const middle = new Listing("m", "Mazda", "3", 2017, 13000, 80000);
    const scored = scoreListings([carA, carB, middle], {
      price: 10,
      mileage: 0,
      year: 0,
    })!;
    expect(scoreOf(scored, "a")).toBe(100);
    expect(scoreOf(scored, "m")).toBe(50);
    expect(scoreOf(scored, "b")).toBe(0);
  });

  it("ranks best first and gives tied cars the same rank", () => {
    const twinOfA = new Listing("t", "Honda", "Civic", 2014, 10000, 120000);
    const scored = scoreListings([carB, carA, twinOfA], {
      price: 10,
      mileage: 0,
      year: 0,
    })!;
    expect(scored.map((entry) => entry.rank)).toEqual([1, 1, 3]);
    expect(scored[2].listing.id).toBe("b");
  });

  it("returns null when every slider is at 0", () => {
    expect(scoreListings([carA, carB], { price: 0, mileage: 0, year: 0 })).toBe(
      null,
    );
  });
});

describe("score breakdown", () => {
  const middle = new Listing("m", "Mazda", "3", 2017, 13000, 80000);

  it("adds up to the score for every car and slider setting", () => {
    for (let price = 0; price <= MAX_WEIGHT; price++)
      for (let mileage = 0; mileage <= MAX_WEIGHT; mileage++)
        for (let year = 0; year <= MAX_WEIGHT; year++)
          for (const entry of scoreListings([carA, carB, middle], {
            price,
            mileage,
            year,
          }) ?? []) {
            const total = entry.breakdown.reduce((sum, p) => sum + p.points, 0);
            expect(total).toBe(entry.score);
            const maxTotal = entry.breakdown.reduce((sum, p) => sum + p.max, 0);
            expect(maxTotal).toBe(100);
          }
  });

  it("splits the points by the sliders and gives the cheapest car full price points", () => {
    const scored = scoreListings([carA, carB], DEFAULT_WEIGHTS)!;
    const breakdownOf = (id: string) =>
      scored.find((entry) => entry.listing.id === id)!.breakdown;
    // Sliders 8 / 3 / 3 split 100 points into 57 / 21 / 21; the leftover point goes to price.
    expect(breakdownOf("a").map((p) => p.max)).toEqual([58, 21, 21]);
    expect(breakdownOf("a")[0].points).toBe(58);
    expect(breakdownOf("b")[0].points).toBe(0);
    expect(breakdownOf("b")[1].points).toBe(21);
  });

  it("follows the sliders: more weight on price means more price points", () => {
    const low = scoreListings([carA, carB], { price: 2, mileage: 5, year: 5 })!;
    const high = scoreListings([carA, carB], {
      price: 9,
      mileage: 5,
      year: 5,
    })!;
    const cheapPricePoints = (scored: ScoredListing[]) =>
      scored.find((entry) => entry.listing.id === "a")!.breakdown[0].points;
    expect(cheapPricePoints(high)).toBeGreaterThan(cheapPricePoints(low));
  });

  it("leaves out factors whose slider is at 0", () => {
    const scored = scoreListings([carA, carB], {
      price: 5,
      mileage: 0,
      year: 5,
    })!;
    expect(scored[0].breakdown.map((p) => p.factor)).toEqual(["price", "year"]);
  });
});

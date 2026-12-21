import { describe, expect, it } from "vitest";
import { dealRatings } from "./dealRating";
import { Listing } from "./listing";
import { shortlistStats } from "./shortlistStats";

const civic = new Listing("a", "Honda", "Civic", 2019, 17900, 48000);
const camry = new Listing("b", "Toyota", "Camry", 2018, 16500, 62000);
const cx5 = new Listing("c", "Mazda", "CX-5", 2017, 15200, 81000);
const priceOnly = { price: 10, mileage: 0, year: 0 };

describe("shortlistStats", () => {
  it("has nothing to show when no cars are saved", () => {
    expect(shortlistStats([], null)).toBeNull();
  });

  it("reports the count, price range and average mileage", () => {
    const stats = shortlistStats([civic, camry, cx5], null)!;
    expect(stats.count).toBe(3);
    expect(stats.lowestPrice).toBe(15200);
    expect(stats.highestPrice).toBe(17900);
    expect(stats.averageMileage).toBe(63667);
  });

  it("names the highest-scoring car as the top pick", () => {
    const cars = [civic, camry, cx5];
    const stats = shortlistStats(cars, dealRatings(cars, priceOnly))!;
    expect(stats.topPick).toEqual({ listing: cx5, score: 100 });
  });

  it("has no top pick with a single car, since there is nothing to beat", () => {
    expect(
      shortlistStats([civic], dealRatings([civic], priceOnly))!.topPick,
    ).toBeNull();
  });
});

import { describe, expect, it } from "vitest";
import {
  dealForScore,
  dealRatings,
  filterByDeal,
  sortListings,
} from "./dealRating";
import { Listing } from "./listing";
import { DEFAULT_WEIGHTS } from "./score";

const cheapOld = new Listing("a", "Honda", "Civic", 2014, 10000, 120000);
const pricyNew = new Listing("b", "Toyota", "Corolla", 2020, 16000, 40000);
const middle = new Listing("c", "Mazda", "3", 2017, 13000, 80000);

describe("dealRatings", () => {
  it("calls the top-scoring car a great deal and the lowest a poor deal", () => {
    const deals = dealRatings([cheapOld, pricyNew, middle], {
      price: 10,
      mileage: 0,
      year: 0,
    })!;
    expect(deals.get("a")).toEqual({
      rating: "great",
      label: "Great deal",
      score: 100,
      breakdown: [{ factor: "price", points: 100, max: 100 }],
    });
    expect(deals.get("c")!.rating).toBe("good");
    expect(deals.get("b")!.rating).toBe("poor");
  });

  it("follows the sliders: maxing mileage makes the low-mileage car the great deal", () => {
    const deals = dealRatings([cheapOld, pricyNew], {
      price: 0,
      mileage: 10,
      year: 0,
    })!;
    expect(deals.get("b")!.rating).toBe("great");
    expect(deals.get("a")!.rating).toBe("poor");
  });

  it("calls 80 to 100 great, 50 to 79 good, 25 to 49 fair, and under 25 poor", () => {
    const ratingOf = (score: number) => dealForScore(score).rating;
    expect([100, 80].map(ratingOf)).toEqual(["great", "great"]);
    expect([79, 50].map(ratingOf)).toEqual(["good", "good"]);
    expect([49, 25].map(ratingOf)).toEqual(["fair", "fair"]);
    expect([24, 0].map(ratingOf)).toEqual(["poor", "poor"]);
  });

  it("gives no rating with only one saved car", () => {
    expect(dealRatings([cheapOld], DEFAULT_WEIGHTS)).toBeNull();
  });
});

describe("sortListings", () => {
  const cars = [pricyNew, cheapOld, middle];
  const ids = (listings: Listing[]) => listings.map((l) => l.id);

  it("sorts by lowest price, lowest mileage, and newest", () => {
    expect(ids(sortListings(cars, "price", null))).toEqual(["a", "c", "b"]);
    expect(ids(sortListings(cars, "mileage", null))).toEqual(["b", "c", "a"]);
    expect(ids(sortListings(cars, "newest", null))).toEqual(["b", "c", "a"]);
  });

  it("puts the best deal first", () => {
    const deals = dealRatings(cars, { price: 10, mileage: 0, year: 0 });
    expect(ids(sortListings(cars, "best", deals))).toEqual(["a", "c", "b"]);
  });

  it("does not reorder the saved list itself", () => {
    sortListings(cars, "price", null);
    expect(ids(cars)).toEqual(["b", "a", "c"]);
  });
});

describe("filterByDeal", () => {
  const cars = [cheapOld, pricyNew, middle];
  const deals = dealRatings(cars, { price: 10, mileage: 0, year: 0 });

  it("shows only cars with a chosen rating", () => {
    expect(filterByDeal(cars, deals, new Set(["great", "poor"]))).toEqual([
      cheapOld,
      pricyNew,
    ]);
  });

  it("shows every car when no rating is chosen", () => {
    expect(filterByDeal(cars, deals, new Set())).toEqual(cars);
  });

  it("shows every car when there are no ratings yet", () => {
    expect(filterByDeal([cheapOld], null, new Set(["great"]))).toEqual([
      cheapOld,
    ]);
  });
});

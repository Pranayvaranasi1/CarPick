import { describe, expect, it } from "vitest";
import { withLocation } from "./carLocation";
import { Listing } from "./listing";
import { distanceMiles, localComparison } from "./localDeals";

const lafayette = { label: "Lafayette, IN", lat: 40.4167, lon: -86.8753 };
const westLafayette = {
  label: "West Lafayette, IN",
  lat: 40.4259,
  lon: -86.9081,
};
const chicago = { label: "Chicago, IL", lat: 41.8756, lon: -87.6244 };

function car(
  id: string,
  model: string,
  year: number,
  price: number,
  location?: typeof lafayette,
  mileage = 60000,
): Listing {
  return withLocation(
    new Listing(id, "Honda", model, year, price, mileage),
    location,
  );
}

describe("distanceMiles", () => {
  it("measures real distances between cities", () => {
    expect(distanceMiles(lafayette, chicago)).toBeCloseTo(108, -1);
    expect(distanceMiles(lafayette, westLafayette)).toBeLessThan(3);
    expect(distanceMiles(lafayette, lafayette)).toBe(0);
  });
});

describe("localComparison", () => {
  it("compares a car with the average of similar cars nearby", () => {
    const cheap = car("a", "Civic", 2018, 12000, lafayette);
    const listings = [
      cheap,
      car("b", "Civic", 2018, 13000, lafayette),
      car("c", "Civic", 2018, 14000, lafayette),
    ];
    const comparison = localComparison(cheap, listings)!;
    expect(comparison.difference).toBe(-1500);
    expect(comparison.average).toBe(13500);
    expect(comparison.comparables.map(({ listing }) => listing.id)).toEqual([
      "b",
      "c",
    ]);
  });

  it("gives the difference as a percent and the similar cars' average mileage", () => {
    const cheap = car("a", "Civic", 2018, 12000, lafayette, 62000);
    const comparison = localComparison(cheap, [
      cheap,
      car("b", "Civic", 2018, 13000, lafayette, 55000),
      car("c", "Civic", 2018, 14000, lafayette, 40000),
    ])!;
    expect(Math.round(comparison.percent)).toBe(-11);
    expect(comparison.averageMileage).toBe(47500);
  });

  it("only counts the same model within two model years", () => {
    const civic = car("a", "Civic", 2018, 12000, lafayette);
    const listings = [
      civic,
      car("b", "Civic", 2020, 13000, lafayette),
      car("c", "Civic", 2021, 20000, lafayette),
      car("d", "Accord", 2018, 20000, lafayette),
    ];
    expect(
      localComparison(civic, listings)!.comparables.map(
        ({ listing }) => listing.id,
      ),
    ).toEqual(["b"]);
  });

  it("ignores similar cars more than 50 miles away or with no location", () => {
    const civic = car("a", "Civic", 2018, 12000, lafayette);
    const listings = [
      civic,
      car("b", "Civic", 2018, 13000, chicago),
      car("c", "Civic", 2018, 13000),
    ];
    expect(localComparison(civic, listings)!.comparables).toEqual([]);
  });

  it("lists the closest similar cars first", () => {
    const civic = car("a", "Civic", 2018, 12000, lafayette);
    const listings = [
      civic,
      car("far", "Civic", 2018, 13000, { ...lafayette, lat: 40.7 }),
      car("near", "Civic", 2018, 13000, westLafayette),
    ];
    expect(
      localComparison(civic, listings)!.comparables.map(
        ({ listing }) => listing.id,
      ),
    ).toEqual(["near", "far"]);
  });

  it("has nothing to say about a car with no location", () => {
    const civic = car("a", "Civic", 2018, 12000);
    expect(localComparison(civic, [civic])).toBeNull();
  });
});

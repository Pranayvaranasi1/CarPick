import { describe, expect, it } from "vitest";
import { badgesFor, milesPerYear } from "./badges";
import { Listing } from "./listing";

const YEAR = 2026;
const civic = new Listing("a", "Honda", "Civic", 2018, 14500, 62000);
const camry = new Listing("b", "Toyota", "Camry", 2016, 12000, 140000);
const cx5 = new Listing("c", "Mazda", "CX-5", 2020, 19900, 95000);

function labels(listings: Listing[], id: string): string[] {
  return badgesFor(listings, YEAR)
    .get(id)!
    .map((badge) => badge.label);
}

describe("milesPerYear", () => {
  it("divides mileage by the car's age", () => {
    expect(milesPerYear(civic, YEAR)).toBe(7750);
  });

  it("treats this year's and next year's cars as one year old", () => {
    const brandNew = new Listing("n", "Kia", "Soul", 2027, 25000, 3000);
    expect(milesPerYear(brandNew, YEAR)).toBe(3000);
  });
});

describe("badgesFor", () => {
  it("labels the cheapest, lowest-mileage and newest cars", () => {
    const cars = [civic, camry, cx5];
    expect(labels(cars, "b")).toEqual(["Lowest price"]);
    expect(labels(cars, "a")).toEqual(["Lowest miles", "Low miles/yr"]);
    // 95,000 miles over 6 years is 15,833 a year, well above average.
    expect(labels(cars, "c")).toEqual(["Newest", "High miles: 15,833/yr"]);
  });

  it("gives no 'best' badges to a single saved car", () => {
    expect(labels([camry], "b")).toEqual([]);
  });

  it("skips a badge when every car ties on it", () => {
    const sameYear = new Listing("d", "Ford", "Focus", 2018, 9000, 120000);
    expect(labels([civic, sameYear], "a")).not.toContain("Newest");
    expect(labels([civic, sameYear], "d")).not.toContain("Newest");
  });
});

describe("high miles warning", () => {
  it("warns about a car driven well over 15,000 miles a year", () => {
    const hardUsed = new Listing("h", "Ford", "Fusion", 2020, 9000, 120000);
    const [badge] = badgesFor([hardUsed], YEAR).get("h")!;
    expect(badge.kind).toBe("high-use");
    expect(badge.label).toBe("High miles: 20,000/yr");
    expect(badge.detail).toContain("13,500");
  });

  it("doesn't warn at exactly 15,000 a year, or for a normal 12,000–15,000", () => {
    const atLimit = new Listing("l", "Ford", "Fusion", 2020, 9000, 90000);
    const normal = new Listing("n", "Ford", "Fusion", 2020, 9000, 78000);
    expect(labels([atLimit], "l")).toEqual([]);
    expect(labels([normal], "n")).toEqual([]);
  });
});

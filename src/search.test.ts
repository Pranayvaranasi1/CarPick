import { describe, expect, it } from "vitest";
import { Listing } from "./listing";
import { filterBySearch, matchesSearch } from "./search";

const lafayette = { label: "Lafayette, IN", lat: 40.42, lon: -86.88 };
const chicago = { label: "Chicago, IL", lat: 41.88, lon: -87.63 };
const civic = new Listing(
  "a",
  "Honda",
  "Civic",
  2018,
  13500,
  62000,
  undefined,
  undefined,
  undefined,
  lafayette,
);
const camry = new Listing(
  "b",
  "Toyota",
  "Camry",
  2016,
  12000,
  88000,
  undefined,
  undefined,
  undefined,
  chicago,
);
const noPlace = new Listing("c", "Ford", "Focus", 2015, 8000, 99000);

describe("searching saved cars", () => {
  it("finds a car by model, ignoring case", () => {
    expect(filterBySearch([civic, camry], "civic")).toEqual([civic]);
    expect(filterBySearch([civic, camry], "CAMRY")).toEqual([camry]);
  });

  it("matches every word against the year, make, model and city", () => {
    expect(matchesSearch(civic, "2018 honda")).toBe(true);
    expect(matchesSearch(civic, "civic lafayette")).toBe(true);
    expect(matchesSearch(civic, "civic chicago")).toBe(false);
  });

  it("shows every car when the search is blank", () => {
    expect(filterBySearch([civic, camry, noPlace], "  ")).toEqual([
      civic,
      camry,
      noPlace,
    ]);
  });

  it("still finds cars that have no location", () => {
    expect(filterBySearch([civic, noPlace], "focus")).toEqual([noPlace]);
  });
});

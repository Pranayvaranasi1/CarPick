import { describe, expect, it } from "vitest";
import { NO_FILTERS, filterByDetails } from "./carFilters";
import { Listing } from "./listing";

const cheapSuv = new Listing("a", "Honda", "CR-V", 2018, 18000, 60000).with({
  bodyType: "suv",
});
const pricySuv = new Listing("b", "BMW", "X5", 2021, 42000, 30000).with({
  bodyType: "suv",
});
const oldSedan = new Listing("c", "Toyota", "Camry", 2012, 9000, 140000).with({
  bodyType: "sedan",
});
const noType = new Listing("d", "Ford", "Focus", 2016, 11000, 80000);
const cars = [cheapSuv, pricySuv, oldSedan, noType];
const ids = (listings: Listing[]) => listings.map((car) => car.id);

describe("filterByDetails", () => {
  it("shows every car when no filter is picked", () => {
    expect(ids(filterByDetails(cars, NO_FILTERS))).toEqual([
      "a",
      "b",
      "c",
      "d",
    ]);
  });

  it("shows only SUVs under $25,000 when both are picked", () => {
    const shown = filterByDetails(cars, {
      ...NO_FILTERS,
      type: "suv",
      maxPrice: 25000,
    });
    expect(ids(shown)).toEqual(["a"]);
  });

  it("keeps cars at or under the mileage limit", () => {
    const shown = filterByDetails(cars, { ...NO_FILTERS, maxMileage: 80000 });
    expect(ids(shown)).toEqual(["a", "b", "d"]);
  });

  it("leaves out cars saved without a type once a type is picked", () => {
    const shown = filterByDetails(cars, { ...NO_FILTERS, type: "sedan" });
    expect(ids(shown)).toEqual(["c"]);
  });
});

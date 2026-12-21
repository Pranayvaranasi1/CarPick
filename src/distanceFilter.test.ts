import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  filterByDistance,
  loadSearchArea,
  saveSearchArea,
} from "./distanceFilter";
import { Listing } from "./listing";

// Lafayette, West Lafayette (about 2 miles away), Logansport (about 36 miles) and Chicago (about 110).
const lafayette = { label: "47901", lat: 40.4167, lon: -86.8753 };
const westLafayette = { label: "47906", lat: 40.4259, lon: -86.9081 };
const logansport = { label: "46947", lat: 40.7545, lon: -87.63 };
const chicago = { label: "60601", lat: 41.8857, lon: -87.6229 };

function carAt(id: string, location?: typeof lafayette): Listing {
  return new Listing(id, "Honda", "Civic", 2018, 14500, 62000).with({
    location,
  });
}

const cars = [
  carAt("west-lafayette", westLafayette),
  carAt("logansport", logansport),
  carAt("chicago", chicago),
  carAt("nowhere"),
];

describe("filterByDistance", () => {
  it("keeps only the cars within the distance picked", () => {
    const ids = (miles: number) =>
      filterByDistance(cars, lafayette, miles).nearby.map((car) => car.id);
    expect(ids(5)).toEqual(["west-lafayette"]);
    expect(ids(30)).toEqual(["west-lafayette"]);
    expect(ids(50)).toEqual(["west-lafayette", "logansport"]);
    expect(ids(500)).toEqual(["west-lafayette", "logansport", "chicago"]);
  });

  it("counts cars saved without a ZIP, which it can't place", () => {
    expect(filterByDistance(cars, lafayette, 50).withoutLocation).toBe(1);
  });
});

describe("search area storage", () => {
  beforeEach(() => {
    const items = new Map<string, string>();
    vi.stubGlobal("localStorage", {
      getItem: (key: string) => items.get(key) ?? null,
      setItem: (key: string, value: string) => void items.set(key, value),
    });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("remembers the distance and home ZIP", () => {
    saveSearchArea({ miles: 15, home: lafayette });
    expect(loadSearchArea()).toEqual({ miles: 15, home: lafayette });
  });

  it("ignores a distance that isn't one of the choices", () => {
    localStorage.setItem(
      "used-car-compare.search-area",
      JSON.stringify({ miles: 7, home: "nope" }),
    );
    expect(loadSearchArea()).toEqual({ miles: null, home: undefined });
  });
});

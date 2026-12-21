import { beforeEach, describe, expect, it, vi } from "vitest";
import { DEALER_DATA_COMING_SOON } from "./dealerData";
import { Listing } from "./listing";
import {
  DEFAULT_PRIORITY_FILTERS,
  filterByPriorities,
  loadPriorityFilters,
  pickYear,
  prioritiesHideAllMessage,
  priorityRatings,
  savePriorityFilters,
  yearRangeLabel,
  type PriorityFilters,
} from "./priorityFilters";

/** Scores as CarPick's server gives them: 1–10 and how many listings each is based on. */
const scored = (price: number | null, mileage: number | null) => ({
  marketScores: {
    price: { score: price, listings: price === null ? 3 : 143, radius: 100 },
    mileage: { score: mileage, listings: 610, radius: 100 },
    basis: { price: 1, mileage: 1, year: 2019, zip: "47901", body: "sedan" },
    date: "2026-12-03",
  },
});
const camry = new Listing("camry", "Toyota", "Camry", 2019, 18000, 40000).with(
  scored(9, 6),
);
const accord = new Listing(
  "accord",
  "Honda",
  "Accord",
  2017,
  20000,
  60000,
).with(scored(8, 2));
// Too few similar listings for a price score.
const civic = new Listing("civic", "Honda", "Civic", 2021, 26000, 20000).with(
  scored(null, 9),
);
// Not scored yet.
const golf = new Listing("golf", "Volkswagen", "Golf", 2023, 19000, 30000);
const cars = [camry, accord, civic, golf];

const filtersWith = (changes: Partial<PriorityFilters>): PriorityFilters => ({
  ...DEFAULT_PRIORITY_FILTERS,
  ...changes,
});
const ids = (list: Listing[]) => list.map((car) => car.id);

describe("priority ratings", () => {
  it("are each car's price and mileage scores, with how many listings each is based on", () => {
    const ratings = priorityRatings(cars);
    expect(ratings.get("camry")).toEqual({
      price: { score: 9, listings: 143, radius: 100 },
      mileage: { score: 6, listings: 610, radius: 100 },
    });
    expect(ratings.get("civic")?.price).toEqual({
      score: null,
      listings: 3,
      radius: 100,
    });
    expect(ratings.get("golf")).toEqual({
      price: undefined,
      mileage: undefined,
    });
  });
});

describe("priority filters", () => {
  const ratings = priorityRatings(cars);

  it("shows every car while every priority is off and any year is allowed", () => {
    expect(filterByPriorities(cars, ratings, DEFAULT_PRIORITY_FILTERS)).toEqual(
      cars,
    );
  });

  it("with Price at 8, shows only cars with a price score of 8 or higher", () => {
    const price8 = filtersWith({ price: { on: true, min: 8 } });
    // The Civic has too few listings for a score and the Golf isn't scored yet.
    expect(ids(filterByPriorities(cars, ratings, price8))).toEqual([
      "camry",
      "accord",
    ]);
  });

  it("with Mileage at 6, leaves out a car without a mileage score", () => {
    const mileage6 = filtersWith({ mileage: { on: true, min: 6 } });
    expect(ids(filterByPriorities(cars, ratings, mileage6))).toEqual([
      "camry",
      "civic",
    ]);
  });

  it("ignores a priority's number while it's turned off", () => {
    const offAt10 = filtersWith({ price: { on: false, min: 10 } });
    expect(filterByPriorities(cars, ratings, offAt10)).toEqual(cars);
  });

  it("shows one year, or a range with both years included", () => {
    const only2019 = filtersWith({ year: { from: 2019, to: 2019 } });
    expect(ids(filterByPriorities(cars, ratings, only2019))).toEqual(["camry"]);
    const from2019to2023 = filtersWith({ year: { from: 2019, to: 2023 } });
    expect(ids(filterByPriorities(cars, ratings, from2019to2023))).toEqual([
      "camry",
      "civic",
      "golf",
    ]);
  });
});

describe("when priorities hide every car", () => {
  const priceOn: PriorityFilters = {
    ...DEFAULT_PRIORITY_FILTERS,
    price: { on: true, min: 5 },
  };
  const yearOnly: PriorityFilters = {
    ...DEFAULT_PRIORITY_FILTERS,
    year: { from: 2020, to: null },
  };

  // Regression: the hosted site has no dealer listings, so no car can ever reach a price
  // score, yet it told people to lower the slider.
  it("says scores are coming soon on a site without dealer listings", () => {
    const message = prioritiesHideAllMessage(priceOn, DEALER_DATA_COMING_SOON);
    expect(message).toContain("Live dealer listings are coming soon.");
    expect(message).toContain("turn off the Price and Mileage priorities");
    expect(message).not.toContain("Lower a slider");
  });

  it("asks to lower a slider when scores can be looked up", () => {
    expect(prioritiesHideAllMessage(priceOn, undefined)).toBe(
      "No saved cars reach the numbers in Your priorities. Lower a slider or turn one off.",
    );
  });

  it("keeps the usual message when only Year hides cars, which works without dealers", () => {
    expect(
      prioritiesHideAllMessage(yearOnly, DEALER_DATA_COMING_SOON),
    ).toContain("Lower a slider or turn one off.");
  });
});

describe("picking years", () => {
  const any = { from: null, to: null };

  it("picks one year when only From is chosen", () => {
    expect(pickYear(any, "from", 2019)).toEqual({ from: 2019, to: 2019 });
  });

  it("widens to a range when To is picked after", () => {
    expect(pickYear({ from: 2019, to: 2019 }, "to", 2023)).toEqual({
      from: 2019,
      to: 2023,
    });
  });

  it("never leaves the range backwards", () => {
    expect(pickYear({ from: 2019, to: 2023 }, "from", 2024)).toEqual({
      from: 2024,
      to: 2024,
    });
    expect(pickYear({ from: 2019, to: 2023 }, "to", 2017)).toEqual({
      from: 2017,
      to: 2017,
    });
  });

  it("says the range in a few words", () => {
    expect(yearRangeLabel({ from: 2019, to: 2019 })).toBe("2019");
    expect(yearRangeLabel({ from: 2019, to: 2023 })).toBe("2019–2023");
    expect(yearRangeLabel(any)).toBe("Any year");
  });
});

/** A stand-in for the browser's localStorage, since the tests run outside a browser. */
function fakeStorage(): Storage {
  const items = new Map<string, string>();
  return {
    get length() {
      return items.size;
    },
    clear: () => items.clear(),
    getItem: (key) => items.get(key) ?? null,
    key: (index) => [...items.keys()][index] ?? null,
    removeItem: (key) => void items.delete(key),
    setItem: (key, value) => void items.set(key, value),
  };
}

describe("saving priority filters", () => {
  beforeEach(() => vi.stubGlobal("localStorage", fakeStorage()));

  it("keeps the switches, numbers and years after a refresh", () => {
    const filters: PriorityFilters = {
      price: { on: true, min: 7 },
      mileage: { on: false, min: 3 },
      year: { from: 2019, to: 2023 },
    };
    savePriorityFilters(filters);
    expect(loadPriorityFilters()).toEqual(filters);
  });

  it("falls back to the defaults for anything missing or out of range", () => {
    localStorage.setItem(
      "carpick.priority-filters",
      JSON.stringify({
        price: { on: true, min: 42 },
        year: { from: 2023, to: 2019 },
      }),
    );
    expect(loadPriorityFilters()).toEqual(DEFAULT_PRIORITY_FILTERS);
  });
});

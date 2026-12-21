import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Listing } from "./listing";
import { loadListings, saveListings } from "./listingStore";
import {
  describeMonths,
  isWarranty,
  loadYearlyMiles,
  parseWarranty,
  saveYearlyMiles,
  warrantyOutlook,
  type Warranty,
} from "./warranty";

const today = new Date(2026, 10, 30); // Nov 30, 2026
/** Finish line: a 2019 Camry with 35,000 miles, covered to Mar 1, 2029 or 60,000 miles. */
const camryWarranty: Warranty = { endDate: "2029-03-01", mileLimit: 60000 };

describe("warrantyOutlook", () => {
  it("says the miles run out first at 12,000 miles a year, in about 2 years 1 month", () => {
    const outlook = warrantyOutlook(camryWarranty, 35000, 12000, today);
    expect(outlook).toMatchObject({
      kind: "active",
      firstLimit: "miles",
      monthsLeft: 25,
      milesLeft: 25000,
    });
    expect(describeMonths(25)).toBe("2 years 1 month");
  });

  it("says the date runs out first at 8,000 miles a year, after about 2 years 3 months", () => {
    const outlook = warrantyOutlook(camryWarranty, 35000, 8000, today);
    expect(outlook).toMatchObject({
      kind: "active",
      firstLimit: "date",
      monthsLeft: 27,
    });
    expect(outlook.kind === "active" && outlook.until).toEqual(
      new Date(2029, 2, 1),
    );
    // About 2.25 years at 8,000 a year on top of 35,000.
    expect(outlook.kind === "active" && outlook.milesOnEndDate).toBeCloseTo(
      53000,
      -2,
    );
  });

  it("says the warranty already ended by date, by miles, or both", () => {
    expect(
      warrantyOutlook(
        { endDate: "2025-06-01", mileLimit: 100000 },
        40000,
        12000,
        today,
      ),
    ).toEqual({ kind: "ended", because: "date" });
    expect(
      warrantyOutlook(
        { endDate: "2030-01-01", mileLimit: 36000 },
        40000,
        12000,
        today,
      ),
    ).toEqual({ kind: "ended", because: "miles" });
    expect(
      warrantyOutlook(
        { endDate: "2025-06-01", mileLimit: 36000 },
        40000,
        12000,
        today,
      ),
    ).toEqual({ kind: "ended", because: "both" });
  });
});

describe("parseWarranty", () => {
  it("reads a date and a mileage typed with commas", () => {
    expect(parseWarranty("2029-03-01", "60,000")).toEqual({
      warranty: camryWarranty,
    });
  });

  it("says what's wrong with each box", () => {
    expect(parseWarranty("", "lots")).toEqual({
      errors: {
        endDate: "Pick the day the warranty ends.",
        mileLimit: "Enter the mileage limit, like 60,000.",
      },
    });
    expect(parseWarranty("2029-02-30", "60000")).toHaveProperty(
      "errors.endDate",
    );
  });

  it("describes short and exact spans", () => {
    expect(describeMonths(0)).toBe("less than a month");
    expect(describeMonths(5)).toBe("5 months");
    expect(describeMonths(24)).toBe("2 years");
  });
});

describe("warranty storage", () => {
  const items = new Map<string, string>();
  beforeEach(() => {
    items.clear();
    vi.stubGlobal("localStorage", {
      getItem: (key: string) => items.get(key) ?? null,
      setItem: (key: string, value: string) => void items.set(key, value),
    });
  });
  afterEach(() => vi.unstubAllGlobals());

  it("keeps each car's own warranty after a refresh", () => {
    const civicWarranty: Warranty = {
      endDate: "2027-08-15",
      mileLimit: 100000,
    };
    saveListings([
      new Listing("camry", "Toyota", "Camry", 2019, 18000, 35000).with({
        warranty: camryWarranty,
      }),
      new Listing("civic", "Honda", "Civic", 2020, 20000, 30000).with({
        warranty: civicWarranty,
      }),
      new Listing("old", "Toyota", "Camry", 2018, 17000, 45000),
    ]);
    const [camry, civic, old] = loadListings();
    expect(camry.warranty).toEqual(camryWarranty);
    expect(civic.warranty).toEqual(civicWarranty);
    expect(old.warranty).toBeUndefined();
    expect(isWarranty({ endDate: "soon", mileLimit: 5 })).toBe(false);
  });

  it("keeps one yearly mileage for every car, starting at 12,000", () => {
    expect(loadYearlyMiles()).toBe(12000);
    saveYearlyMiles(8000);
    expect(loadYearlyMiles()).toBe(8000);
  });
});

import { describe, expect, it } from "vitest";
import type { CarSpecs } from "./carSpecs";
import { Listing } from "./listing";
import { upgradeComparison, type UpgradeCar } from "./upgrade";

function car(
  id: string,
  year: number,
  price: number,
  mileage: number,
  extras: Partial<UpgradeCar> = {},
): UpgradeCar {
  return {
    listing: new Listing(id, "Toyota", "Camry", year, price, mileage),
    specs: null,
    safety: null,
    ...extras,
  };
}

function specs(combinedMpg: number, annualFuelCost: number): CarSpecs[] {
  return [
    {
      id: 1,
      engine: "4 cyl, 2.5 L",
      transmission: "Automatic (8-speed)",
      drive: "Front-Wheel Drive",
      fuel: "Regular Gasoline",
      cityMpg: combinedMpg - 4,
      highwayMpg: combinedMpg + 6,
      combinedMpg,
      annualFuelCost,
      isElectric: false,
      vehicleClass: "Midsize Cars",
    },
  ];
}

// Example: $3,000 more for a car 2 years newer with 25,000 fewer miles.
const older = car("old", 2018, 17000, 45000);
const newer = car("new", 2020, 20000, 20000);

describe("upgradeComparison", () => {
  it("shows what the extra money buys, and what it costs per year and per mile", () => {
    const upgrade = upgradeComparison(older, newer);
    expect(upgrade.priceGap).toBe(3000);
    expect(upgrade.pricier.id).toBe("new");
    expect(upgrade.yearsNewer).toBe(2);
    expect(upgrade.fewerMiles).toBe(25000);
    // No fuel or safety data for these two, so nothing else to list.
    expect(upgrade.items).toEqual([]);
    expect(upgrade.rates).toEqual([
      "$1,500 per year newer",
      "12¢ per mile less on the odometer",
    ]);
  });

  it("works whichever order the two cars come in", () => {
    expect(upgradeComparison(newer, older).cheaper.id).toBe("old");
  });

  it("shows what's worse too, after the improvements", () => {
    const pricierButWorse = car("x", 2019, 21000, 80000, {
      specs: specs(28, 2200),
      safety: { stars: { low: 4, high: 4 }, recalls: [] },
    });
    const cheap = car("c", 2018, 17000, 45000, {
      specs: specs(34, 1750),
      safety: {
        stars: { low: 5, high: 5 },
        recalls: [
          { part: "Fuel pump", year: "2020" },
          { part: "Airbag", year: "2021" },
        ],
      },
    });
    const upgrade = upgradeComparison(cheap, pricierButWorse);
    expect(upgrade.yearsNewer).toBe(1);
    expect(upgrade.fewerMiles).toBe(-35000);
    expect(upgrade.items).toEqual([
      {
        label: "2 fewer recalls",
        detail: "For that model year, from NHTSA",
        better: true,
      },
      {
        label: "6 mpg worse",
        detail: "About $450 a year more on fuel",
        better: false,
      },
      {
        label: "1 fewer safety star",
        detail: "NHTSA overall crash-test rating",
        better: false,
      },
    ]);
    // Paying more for more miles isn't a saving, so there's no per-mile rate.
    expect(upgrade.rates).toEqual(["$4,000 per year newer"]);
  });

  it("doesn't call MPG better when a car saved without a version could be either", () => {
    const fixed = car("f", 2025, 12000, 100000, { specs: specs(28, 2700) });
    const anyCamry = car("a", 2018, 17000, 45000, {
      // Every 2018 Camry version, from the 34 mpg gas car to the 52 mpg hybrid.
      specs: [...specs(26, 2500), ...specs(52, 1100)],
    });
    const upgrade = upgradeComparison(fixed, anyCamry);
    expect(upgrade.items.some((item) => item.label.includes("mpg"))).toBe(
      false,
    );
  });

  it("leaves out what isn't known or doesn't differ", () => {
    const twin = car("t", 2018, 18000, 45000, { specs: specs(34, 1750) });
    const upgrade = upgradeComparison(older, twin);
    expect(upgrade.yearsNewer).toBe(0);
    expect(upgrade.fewerMiles).toBe(0);
    expect(upgrade.items).toEqual([]);
    expect(upgrade.rates).toEqual([]);
  });
});

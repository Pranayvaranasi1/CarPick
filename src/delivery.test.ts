import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  compareWithNearby,
  drivingMiles,
  gasCost,
  gettingHomeCost,
  isDelivery,
  parseAmount,
} from "./delivery";
import { Listing, type CarLocation } from "./listing";
import { loadListings, saveListings } from "./listingStore";

const lafayette: CarLocation = { label: "47901", lat: 40.4167, lon: -86.8753 };
const denver: CarLocation = { label: "80202", lat: 39.7525, lon: -104.9995 };

/** Example: a Camry near home and a cheaper one in Denver. */
const nearCamry = new Listing(
  "near",
  "Toyota",
  "Camry",
  2020,
  20000,
  30000,
).with({ location: lafayette });
const farCamry = new Listing("far", "Toyota", "Camry", 2019, 18000, 35000).with(
  { location: denver },
);

describe("getting a far-away car home", () => {
  it("says you'd still save $800 after $1,200 of shipping", () => {
    const verdict = compareWithNearby(
      farCamry,
      1200,
      [nearCamry, farCamry],
      lafayette,
    );
    expect(verdict).toMatchObject({ kind: "compared", savings: 800 });
    expect(verdict.kind === "compared" && verdict.text).toBe(
      "The 2019 Toyota Camry is $2,000 cheaper, but it costs $1,200 to get home, so you'd still save $800 compared with the 2020 Toyota Camry in your ZIP code.",
    );
  });

  it("says the far car costs $500 more after $2,500 of shipping", () => {
    const verdict = compareWithNearby(
      farCamry,
      2500,
      [nearCamry, farCamry],
      lafayette,
    );
    expect(verdict).toMatchObject({ kind: "compared", savings: -500 });
    expect(verdict.kind === "compared" && verdict.text).toMatch(
      /so it costs \$500 more than the 2020 Toyota Camry/,
    );
  });

  it("works out the drive and gas for a pickup", () => {
    const miles = drivingMiles(denver, lafayette);
    expect(miles).toBeGreaterThan(1050);
    expect(miles).toBeLessThan(1150);
    expect(gasCost(1000, 40, 3.2)).toBe(80);
    expect(
      gettingHomeCost({ method: "pickup", ticket: 150, hotel: 120 }, 1000, 40),
    ).toEqual({ total: 350, miles: 1000, gas: 80 });
  });

  it("can't work out a pickup without the car's ZIP or an MPG", () => {
    expect(gettingHomeCost({ method: "pickup" }, null, 40)).toBeNull();
    expect(gettingHomeCost({ method: "pickup" }, 1000, null)).toBeNull();
  });

  it("only compares with saved cars within 50 miles of home", () => {
    expect(compareWithNearby(farCamry, 1200, [farCamry], lafayette)).toEqual({
      kind: "no-nearby",
    });
  });

  it("rejects amounts that aren't numbers or are out of range", () => {
    expect(
      parseAmount("$1,200", { min: 0, max: 50000, label: "Shipping" }),
    ).toEqual({ value: 1200 });
    expect(parseAmount("", { min: 0, max: 50000, label: "Shipping" })).toEqual({
      value: undefined,
    });
    expect(
      parseAmount("lots", { min: 0, max: 50000, label: "Shipping" }),
    ).toHaveProperty("error");
    expect(parseAmount("0", { min: 5, max: 150, label: "MPG" })).toHaveProperty(
      "error",
    );
  });
});

describe("delivery in storage", () => {
  const items = new Map<string, string>();
  beforeEach(() =>
    vi.stubGlobal("localStorage", {
      getItem: (key: string) => items.get(key) ?? null,
      setItem: (key: string, value: string) => void items.set(key, value),
    }),
  );
  afterEach(() => vi.unstubAllGlobals());

  it("keeps each car's shipping or pickup after a refresh, and drops a damaged one", () => {
    saveListings([
      farCamry.with({ delivery: { method: "ship", shipping: 1200 } }),
      nearCamry.with({ delivery: { method: "pickup", mpg: -3 } as never }),
    ]);
    const [far, near] = loadListings();
    expect(far.delivery).toEqual({ method: "ship", shipping: 1200 });
    expect(near.delivery).toBeUndefined();
    expect(isDelivery({ method: "fly" })).toBe(false);
  });
});

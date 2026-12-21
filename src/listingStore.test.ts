import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { withLocation } from "./carLocation";
import { Listing } from "./listing";
import { loadListings, saveListings } from "./listingStore";
import { withPriceUpdate } from "./priceTracking";

/** A minimal in-memory stand-in for the browser's localStorage. */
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

const civic = new Listing("a", "Honda", "Civic", 2018, 14500, 62000);
const camry = new Listing("b", "Toyota", "Camry", 2016, 12000, 88000);

describe("listing storage", () => {
  beforeEach(() => {
    vi.stubGlobal("localStorage", fakeStorage());
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("starts empty", () => {
    expect(loadListings()).toEqual([]);
  });

  it("keeps saved listings across a reload", () => {
    expect(saveListings([civic, camry])).toBe(true);
    const loaded = loadListings();
    expect(loaded).toEqual([civic, camry]);
    expect(loaded[0]).toBeInstanceOf(Listing);
    expect(loaded[0].title).toBe("2018 Honda Civic");
  });

  it("recovers from corrupted data instead of crashing", () => {
    localStorage.setItem("used-car-compare.listings", "{not json");
    expect(loadListings()).toEqual([]);
  });

  it("skips malformed entries but keeps good ones", () => {
    localStorage.setItem(
      "used-car-compare.listings",
      JSON.stringify([{ id: "x", make: "Ford" }, civic]),
    );
    expect(loadListings()).toEqual([civic]);
  });

  it("reports failure when the browser refuses to save", () => {
    const storage = fakeStorage();
    storage.setItem = () => {
      throw new Error("QuotaExceededError");
    };
    vi.stubGlobal("localStorage", storage);
    expect(saveListings([civic])).toBe(false);
  });

  it("keeps photo and listing links across a reload", () => {
    const withPhoto = new Listing(
      "p",
      "Kia",
      "Soul",
      2019,
      11000,
      30000,
      "https://images.example.com/soul.jpg",
    );
    saveListings([withPhoto]);
    expect(loadListings()).toEqual([withPhoto]);
  });

  it("keeps the picked version across a reload, and loads older cars without one", () => {
    const withVersion = civic.with({ specsId: 39566 });
    saveListings([withVersion, camry]);
    const [loadedCivic, loadedCamry] = loadListings();
    expect(loadedCivic.specsId).toBe(39566);
    expect(loadedCamry.specsId).toBeUndefined();
  });

  it("still loads cars saved before photos existed", () => {
    localStorage.setItem(
      "used-car-compare.listings",
      JSON.stringify([
        {
          id: "a",
          make: "Honda",
          model: "Civic",
          year: 2018,
          price: 14500,
          mileage: 62000,
        },
      ]),
    );
    expect(loadListings()).toEqual([civic]);
  });

  it("keeps the target price and price history across a reload", () => {
    const tracked = new Listing(
      "t",
      "Honda",
      "Civic",
      2018,
      13500,
      62000,
      undefined,
      14000,
      [
        { price: 15000, date: "2026-10-12" },
        { price: 13500, date: "2026-10-18" },
      ],
    );
    saveListings([tracked]);
    expect(loadListings()).toEqual([tracked]);
  });

  it("keeps a car's location across a reload, and a price update keeps it too", () => {
    const placed = withLocation(civic, {
      label: "Lafayette, IN",
      lat: 40.42,
      lon: -86.88,
    });
    saveListings([withPriceUpdate(placed, 13500, undefined, "2026-10-18")]);
    expect(loadListings()[0].location).toEqual(placed.location);
  });

  it("keeps a car whose stored location is damaged, just without the pin", () => {
    localStorage.setItem(
      "used-car-compare.listings",
      JSON.stringify([{ ...civic, location: { label: "Mars", lat: 500 } }]),
    );
    expect(loadListings()).toEqual([civic]);
  });

  it("keeps a car's type across a reload, and ignores a type not on the list", () => {
    saveListings([civic.with({ bodyType: "sedan" })]);
    expect(loadListings()[0].bodyType).toBe("sedan");
    localStorage.setItem(
      "used-car-compare.listings",
      JSON.stringify([{ ...civic, bodyType: "spaceship" }]),
    );
    expect(loadListings()).toEqual([civic]);
  });

  it("drops a stored car whose photo link isn't https", () => {
    localStorage.setItem(
      "used-car-compare.listings",
      JSON.stringify([{ ...civic, photoUrl: "javascript:alert(1)" }, camry]),
    );
    expect(loadListings()).toEqual([camry]);
  });
});

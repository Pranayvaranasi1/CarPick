import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Listing } from "./listing";
import { loadListings, saveListings } from "./listingStore";
import {
  cacheDealers,
  cachedDealers,
  dealerQuery,
  MapBusyError,
  fetchDealers,
  isShopList,
  nearestConfirmed,
  parseDealers,
  shopFromDealer,
  shopNameError,
} from "./service";

/** A sample home ZIP, 47901 (Lafayette, IN). */
const home = { label: "47901", lat: 40.4167, lon: -86.8753 };

/** Shaped like OpenStreetMap's real answer: a point, a building with a center, a repeat. */
const MAP_ANSWER = {
  elements: [
    {
      type: "node",
      id: 1,
      lat: 40.5238,
      lon: -86.9005,
      tags: { name: "Example Audi North", brand: "Audi", shop: "car" },
    },
    {
      type: "way",
      id: 2,
      center: { lat: 40.4838, lon: -87.1905 },
      tags: {
        name: "Example Audi West",
        shop: "car",
        "addr:city": "Westside",
        phone: "+1 765 555 0100",
      },
    },
    // The same dealership drawn again as a building: shown once.
    {
      type: "way",
      id: 3,
      center: { lat: 40.5238, lon: -86.9005 },
      tags: { name: "Example Audi North" },
    },
    // No name: can't be shown.
    { type: "node", id: 4, lat: 40.4338, lon: -86.8305, tags: { shop: "car" } },
  ],
};

describe("finding dealers", () => {
  it("asks the map for shops of that make's brand within the distance picked", () => {
    const query = dealerQuery("Audi", home, 25);
    expect(query).toContain('["brand"~"^Audi$",i]');
    expect(query).toContain("around:40234,40.4167,-86.8753");
    expect(dealerQuery("Audi", home, 5)).toContain("around:8047,");
  });

  it("lists each dealer once, nearest first, with straight-line miles", () => {
    const dealers = parseDealers(MAP_ANSWER, home);
    expect(dealers.map((d) => d.name)).toEqual([
      "Example Audi North",
      "Example Audi West",
    ]);
    expect(dealers[0].miles).toBeCloseTo(7.6, 0);
    expect(dealers[1]).toMatchObject({
      city: "Westside",
      phone: "+1 765 555 0100",
    });
  });

  it("sends the query to the map service and reads the answer", async () => {
    const fetchFn = (async (_url: string, init: RequestInit) => {
      expect(String(init.body)).toContain(
        encodeURIComponent('"brand"~"^Audi$"'),
      );
      return new Response(JSON.stringify(MAP_ANSWER));
    }) as unknown as typeof fetch;
    expect((await fetchDealers("Audi", home, 25, fetchFn)).length).toBe(2);
    // Example Audi West is about 17 miles away, so a 15-mile search leaves it out.
    expect(
      (await fetchDealers("Audi", home, 15, fetchFn)).map((d) => d.name),
    ).toEqual(["Example Audi North"]);
  });

  it("says the map is busy when it limits requests or is overloaded", async () => {
    for (const status of [429, 502, 504]) {
      const busy = (async () =>
        new Response("busy", { status })) as unknown as typeof fetch;
      await expect(fetchDealers("Audi", home, 15, busy)).rejects.toBeInstanceOf(
        MapBusyError,
      );
    }
  });

  it("keeps two dealers with the same short name in different towns", () => {
    const twoAudis = {
      elements: [
        {
          type: "way",
          id: 10,
          center: { lat: 40.7638, lon: -86.5505 },
          tags: { name: "Audi" },
        },
        {
          type: "way",
          id: 11,
          center: { lat: 40.7338, lon: -87.1505 },
          tags: { name: "Audi" },
        },
      ],
    };
    expect(parseDealers(twoAudis, home)).toHaveLength(2);
  });

  it("finds nothing in an answer that isn't a list", () => {
    expect(parseDealers({ remark: "timeout" }, home)).toEqual([]);
  });
});

describe("saved shops", () => {
  const [northDealer, westDealer] = parseDealers(MAP_ANSWER, home);

  it("picks the closest shop that said yes", () => {
    const shops = [
      { ...shopFromDealer(westDealer, "2026-11-28"), canWork: true },
      { ...shopFromDealer(northDealer, "2026-11-28"), canWork: false },
    ];
    expect(nearestConfirmed(shops, home)?.shop.name).toBe("Example Audi West");
    expect(nearestConfirmed([{ ...shops[1] }], home)).toBeNull();
  });

  it("needs a name for a shop typed in", () => {
    expect(shopNameError("  ")).toBe("Enter the shop's name.");
    expect(shopNameError("Euro Auto Care")).toBeNull();
    expect(isShopList([{ name: "No id" }])).toBe(false);
  });
});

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

describe("remembering dealers", () => {
  beforeEach(() => vi.stubGlobal("localStorage", fakeStorage()));
  afterEach(() => vi.unstubAllGlobals());

  it("remembers dealers for a make, ZIP and distance for a week, then asks again", () => {
    const dealers = parseDealers(MAP_ANSWER, home);
    const day = 24 * 60 * 60 * 1000;
    cacheDealers("Audi", home, 15, dealers, 0);
    expect(cachedDealers("audi", home, 15, 6 * day)).toEqual(dealers);
    expect(cachedDealers("Audi", home, 15, 8 * day)).toBeNull();
    expect(cachedDealers("Audi", home, 25, day)).toBeNull();
    expect(cachedDealers("Toyota", home, 15, day)).toBeNull();
  });
});

describe("shops in storage", () => {
  beforeEach(() => vi.stubGlobal("localStorage", fakeStorage()));
  afterEach(() => vi.unstubAllGlobals());

  it("keeps each car's own shops after a reload", () => {
    const [northDealer] = parseDealers(MAP_ANSWER, home);
    const saved = {
      ...shopFromDealer(northDealer, "2026-11-28"),
      canWork: true,
      note: "Asked for Mike",
    };
    const a4 = new Listing("a4", "Audi", "A4", 2025, 12000, 100000);
    const a5 = new Listing("a5", "Audi", "A5", 2026, 100000, 10000);
    saveListings([a4.with({ shops: [saved] }), a5]);
    const [loadedA4, loadedA5] = loadListings();
    expect(loadedA4.shops).toEqual([saved]);
    expect(loadedA5.shops).toBeUndefined();
  });
});

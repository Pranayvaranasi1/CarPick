import { describe, expect, it } from "vitest";
import type { MarketQuery } from "./autodev.ts";
import {
  findCarsOnVisor,
  findVisorListingFacts,
  findVisorMarketScores,
  findVisorPhoto,
  findVisorPriceMiles,
  scoreAgainst,
  asScoringRow,
  visorCars,
  visorError,
} from "./visor.ts";

/** A Visor listing row as its API sends it. */
function row(overrides: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    id: "d39712b4",
    vin: "5UX33DT04N9K12345",
    year: 2022,
    make: "BMW",
    model: "X4",
    trim: "M40i",
    body_type: "SUV",
    drivetrain: "AWD",
    seating_capacity: 5,
    price: 44898,
    miles: 23777,
    dealer_name: "Autoshow Somerset",
    city: "Somerset",
    state: "NJ",
    postal_code: "08873",
    latitude: 40.5,
    longitude: -74.5,
    distance_miles: 3.2,
    vdp_url: "https://dealer.example/x4",
    photo_urls: [
      "http://insecure.example/a.jpg",
      "https://photos.example/a.jpg",
    ],
    ...overrides,
  };
}

function page(rows: unknown[], total = rows.length, meta: unknown = {}) {
  return {
    data: rows,
    pagination: { limit: 20, offset: 0, total, next_offset: null },
    meta,
  };
}

/** A fake Visor that records each address asked and answers from the list in order. */
function fakeVisor(...answers: (unknown | number)[]) {
  const asked: URL[] = [];
  const headers: (string | null)[] = [];
  const fetchFn = (async (input: string | URL, init?: RequestInit) => {
    asked.push(new URL(String(input)));
    headers.push(new Headers(init?.headers).get("Authorization"));
    const answer = answers[Math.min(asked.length - 1, answers.length - 1)];
    return typeof answer === "number"
      ? Response.json({ error: { code: "x" } }, { status: answer })
      : Response.json(answer);
  }) as typeof fetch;
  return { fetchFn, asked, headers };
}

const search = { make: "BMW", model: "X4", zip: "08873", radius: 25, start: 0 };

describe("Visor: Find cars", () => {
  it("asks once for used and certified cars near the ZIP, nearest first, with the key in a header", async () => {
    const visor = fakeVisor(page([row()], 93));
    const result = await findCarsOnVisor(
      search,
      "vis_live_test",
      visor.fetchFn,
    );
    expect(visor.asked).toHaveLength(1);
    const url = visor.asked[0];
    expect(url.origin + url.pathname).toBe("https://api.visor.vin/v1/listings");
    expect(Object.fromEntries(url.searchParams)).toMatchObject({
      make: "BMW",
      model: "X4",
      postal_code: "08873",
      radius: "25",
      inventory_type: "used,certified",
      sort: "distance",
      limit: "20",
      offset: "0",
    });
    expect(url.searchParams.has("api_key")).toBe(false);
    expect(visor.headers[0]).toBe("Bearer vis_live_test");
    expect(result).toEqual({
      total: 93,
      cars: [
        {
          id: "5UX33DT04N9K12345",
          vin: "5UX33DT04N9K12345",
          year: 2022,
          make: "BMW",
          model: "X4",
          trim: "M40i",
          bodyType: "SUV",
          price: 44898,
          miles: 23777,
          dealerName: "Autoshow Somerset",
          city: "Somerset",
          state: "NJ",
          zip: "08873",
          latitude: 40.5,
          longitude: -74.5,
          distance: 3.2,
          listingUrl: "https://dealer.example/x4",
          photo: "https://photos.example/a.jpg",
          drivetrain: "AWD",
          seats: 5,
        },
      ],
    });
  });

  it("asks for the next page with an offset for Show more", async () => {
    const visor = fakeVisor(page([], 93));
    await findCarsOnVisor({ ...search, start: 20 }, "k", visor.fetchFn);
    expect(visor.asked[0].searchParams.get("offset")).toBe("20");
  });

  it("leaves out listings with no price, a down-payment price, no miles or no VIN", () => {
    expect(
      visorCars([
        row({ price: null }),
        row({ price: 500 }),
        row({ miles: null }),
        row({ vin: undefined }),
        row({ vdp_url: "javascript:alert(1)", photo_urls: "nope" }),
      ]),
    ).toEqual([
      expect.objectContaining({ listingUrl: undefined, photo: undefined }),
    ]);
  });

  it("tries the words as a trim once when Visor says the model matched nothing", async () => {
    const unmatched = page([], 0, {
      warnings: [
        {
          code: "unmatched_filter_value",
          param: "model",
          value: "430i",
          suggestions: [],
        },
      ],
    });
    const visor = fakeVisor(
      unmatched,
      page([row({ model: "4 Series", trim: "430i" })], 1),
    );
    const result = await findCarsOnVisor(
      { ...search, model: "430i" },
      "k",
      visor.fetchFn,
    );
    expect(visor.asked).toHaveLength(2);
    expect(visor.asked[1].searchParams.get("trim")).toBe("430i");
    expect(visor.asked[1].searchParams.has("model")).toBe(false);
    expect(result).toMatchObject({ total: 1 });
  });

  it("doesn't ask again when the model matched but nothing is near", async () => {
    const visor = fakeVisor(page([], 0));
    expect(await findCarsOnVisor(search, "k", visor.fetchFn)).toEqual({
      total: 0,
      cars: [],
    });
    expect(visor.asked).toHaveLength(1);
  });

  it("says plainly when the credit is used up, the key is wrong, or Visor is busy", async () => {
    expect(await findCarsOnVisor(search, "k", fakeVisor(402).fetchFn)).toEqual({
      error:
        "CarPick's free Visor credit is used up, so live dealer listings are paused.",
      status: 402,
    });
    expect(visorError(401).error).toMatch(/didn't accept the API key/);
    expect(visorError(429).status).toBe(429);
    expect(visorError(503).error).toMatch(/busy/);
    expect(visorError(500)).toEqual({
      error: "Visor answered 500. Try again.",
      status: 502,
    });
    const offline = (async () => {
      throw new TypeError("offline");
    }) as typeof fetch;
    expect(await findCarsOnVisor(search, "k", offline)).toEqual({
      error: "Couldn't reach Visor. Try again.",
      status: 502,
    });
  });
});

describe("Visor: a photo for a car added by hand", () => {
  it("takes the first https photo of that year, in one request", async () => {
    const visor = fakeVisor(page([row()]));
    expect(
      await findVisorPhoto(
        { make: "BMW", model: "X4", year: 2022 },
        "k",
        visor.fetchFn,
      ),
    ).toEqual({ photo: "https://photos.example/a.jpg" });
    expect(visor.asked).toHaveLength(1);
    expect(visor.asked[0].searchParams.get("year")).toBe("2022");
  });

  it("tries any year once, then says there's none", async () => {
    const visor = fakeVisor(page([row({ photo_urls: [] })]));
    expect(
      await findVisorPhoto(
        { make: "BMW", model: "X4", year: 2022 },
        "k",
        visor.fetchFn,
      ),
    ).toEqual({ photo: null });
    expect(visor.asked).toHaveLength(2);
    expect(visor.asked[1].searchParams.has("year")).toBe(false);
  });
});

const x4: MarketQuery = {
  make: "BMW",
  model: "X4",
  year: 2022,
  miles: 30_000,
  price: 40_000,
  zip: "08873",
};

/** Similar listings: prices 30k…48k with miles near 30k. */
const similar = [30, 34, 38, 40, 42, 44, 48].map((k, i) =>
  row({ vin: `VIN${i}`, price: k * 1000, miles: 20_000 + i * 3000 }),
);

describe("Visor: market scores", () => {
  it("scores price and mileage from one request of up to 100 nearby listings", async () => {
    const visor = fakeVisor(page(similar, 7));
    const scores = await findVisorMarketScores(x4, "k", visor.fetchFn);
    expect(visor.asked).toHaveLength(1);
    expect(Object.fromEntries(visor.asked[0].searchParams)).toMatchObject({
      year: "2021,2022,2023",
      postal_code: "08873",
      radius: "100",
      limit: "100",
    });
    if ("error" in scores) throw new Error(scores.error);
    // 3 of 7 ask more, 1 ties: (3 + 0.5) / 7 = 0.5 → 1 + round(4.5) = 6.
    expect(scores.price).toMatchObject({
      score: 6,
      listings: 7,
      radius: 100,
      beaten: 3,
      similar: { years: [2021, 2023], miles: [5000, 55000] },
      seen: { low: 30000, middle: 40000, high: 48000, from: 7 },
    });
    expect(scores.price.examples).toHaveLength(4);
    expect(scores.mileage).toMatchObject({
      listings: 7,
      radius: 100,
      beaten: 3,
    });
  });

  it("looks within 300 miles only when 100 found too few", async () => {
    const visor = fakeVisor(page(similar.slice(0, 2)), page(similar));
    const scores = await findVisorMarketScores(x4, "k", visor.fetchFn);
    expect(visor.asked.map((url) => url.searchParams.get("radius"))).toEqual([
      "100",
      "300",
    ]);
    expect(scores).toMatchObject({
      price: { radius: 300, listings: 7 },
      mileage: { radius: 300 },
    });
  });

  it("says how many it found when even 300 miles is too few", async () => {
    const visor = fakeVisor(page(similar.slice(0, 2)));
    const scores = await findVisorMarketScores(x4, "k", visor.fetchFn);
    expect(scores).toMatchObject({
      price: { score: null, listings: 2, radius: 300 },
      mileage: { score: null, listings: 2, radius: 300 },
    });
  });

  it("searches anywhere in the US, once, for a car without a ZIP", async () => {
    const visor = fakeVisor(page(similar));
    await findVisorMarketScores({ ...x4, zip: undefined }, "k", visor.fetchFn);
    expect(visor.asked).toHaveLength(1);
    expect(visor.asked[0].searchParams.has("radius")).toBe(false);
  });

  it("only counts cars with similar miles and a real price for the price score", () => {
    const rows = [
      ...similar,
      row({ price: 500, miles: 30_000 }),
      row({ price: 20_000, miles: 90_000 }),
    ].map((r) => asScoringRow(r, "X4"));
    expect(scoreAgainst(x4, rows, 100, "price").listings).toBe(7);
    expect(scoreAgainst(x4, rows, 100, "miles").listings).toBe(9);
  });
});

describe("Visor: price vs miles chart", () => {
  it("draws up to 100 similar listings from one request, never the car itself", async () => {
    const visor = fakeVisor(page(similar));
    const chart = await findVisorPriceMiles(x4, "k", visor.fetchFn, "VIN0");
    expect(visor.asked).toHaveLength(1);
    if ("error" in chart) throw new Error(chart.error);
    expect(chart.radius).toBe(100);
    expect(chart.years).toEqual([2021, 2023]);
    expect(chart.points).toHaveLength(6);
    expect(chart.points[0]).toMatchObject({
      year: 2022,
      price: 34000,
      dealer: "Autoshow Somerset",
      url: "https://dealer.example/x4",
    });
  });
});

describe("Visor: a saved car's own listing", () => {
  it("reads drivetrain, seats and today's price by VIN in one request", async () => {
    const visor = fakeVisor(page([row({ price: 43500 })]));
    expect(
      await findVisorListingFacts("5UX33DT04N9K12345", "k", visor.fetchFn),
    ).toEqual({ drivetrain: "AWD", seats: 5, listed: true, price: 43500 });
    expect(visor.asked[0].searchParams.get("vin")).toBe("5UX33DT04N9K12345");
    expect(visor.asked[0].searchParams.get("limit")).toBe("1");
  });

  it("says it's no longer listed when Visor has no active listing for the VIN", async () => {
    expect(
      await findVisorListingFacts(
        "5UX33DT04N9K12345",
        "k",
        fakeVisor(page([])).fetchFn,
      ),
    ).toEqual({ listed: false });
  });
});

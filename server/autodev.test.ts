import { describe, expect, it } from "vitest";
import {
  autodevUrl,
  chartPoints,
  findCarPhoto,
  findCars,
  findListingFacts,
  findMarketScores,
  scoreExamples,
  seenRange,
  scoreFromShare,
  parseFindQuery,
  parseListings,
  parsePhotoQuery,
} from "./autodev";

const camrySearch = new URLSearchParams({
  make: "Toyota",
  model: "Camry",
  zip: "47901",
  radius: "25",
});

/** Shaped like auto.dev's answer, with made-up dealers. */
const answer = {
  total: 2,
  data: [
    {
      vin: "4T1B11HK5KU000001",
      location: [-86.88, 40.42],
      vehicle: {
        year: 2019,
        make: "Toyota",
        model: "Camry",
        trim: "SE",
        type: "Sedan",
      },
      retailListing: {
        price: 21500,
        miles: 38000,
        dealer: "Example Toyota",
        city: "Lafayette",
        state: "IN",
        zip: "47901",
        vdp: "https://dealer.example/camry-1",
        primaryImage: "https://photos.example/1.jpg",
      },
    },
    {
      // No price: left out.
      vin: "4T1B11HK5JU000002",
      vehicle: { year: 2018, make: "Toyota", model: "Camry" },
      retailListing: { miles: 50000 },
    },
    {
      vin: "4T1B11HK5HU000003",
      location: [0, 0],
      vehicle: { year: 2017, make: "Toyota", model: "Camry" },
      retailListing: {
        price: 17900,
        miles: 72000,
        dealer: "Other Motors",
        vdp: "http://insecure.example/camry-3",
      },
    },
  ],
};

/** Like auto.dev's answer for BMW's "430i*" trim: the 4 Series. */
const bmwAnswer = {
  total: 2,
  data: ["430i xDrive", "430i"].map((trim, index) => ({
    vin: `WBA4J3C5XKBL0000${index}`,
    vehicle: {
      year: 2019,
      make: "BMW",
      model: "4 Series",
      trim,
    },
    retailListing: { price: 20000 + index, miles: 40000 },
  })),
};

describe("parseFindQuery", () => {
  it("accepts a make, model, ZIP and distance", () => {
    expect(parseFindQuery(camrySearch)).toEqual({
      make: "Toyota",
      model: "Camry",
      zip: "47901",
      radius: 25,
      start: 0,
    });
  });

  it("rejects a bad ZIP, an unlisted distance, or a missing model", () => {
    expect(
      parseFindQuery(
        new URLSearchParams({
          ...Object.fromEntries(camrySearch),
          zip: "6182",
        }),
      ),
    ).toEqual({ error: "Enter a 5-digit ZIP code." });
    expect(
      parseFindQuery(
        new URLSearchParams({
          ...Object.fromEntries(camrySearch),
          radius: "30",
        }),
      ),
    ).toEqual({ error: "Pick how far you'd go." });
    expect(
      parseFindQuery(
        new URLSearchParams({ ...Object.fromEntries(camrySearch), model: "" }),
      ),
    ).toEqual({ error: "Type a model, like Camry." });
  });
});

describe("auto.dev search", () => {
  it("asks for used cars of the make and model near the ZIP, one page at a time", () => {
    const url = new URL(
      autodevUrl({
        make: "Toyota",
        model: "Camry",
        zip: "47901",
        radius: 25,
        start: 20,
      }),
    );
    expect(url.origin + url.pathname).toBe("https://api.auto.dev/listings");
    expect(Object.fromEntries(url.searchParams)).toMatchObject({
      "vehicle.make": "Toyota",
      "vehicle.model": "Camry*",
      zip: "47901",
      distance: "25",
      "retailListing.used": "true",
      limit: "20",
      page: "2",
      includes: "total",
    });
  });

  it("tries the typed model as a trim when no model matches, like BMW 430i", async () => {
    const asked: URLSearchParams[] = [];
    const autodev = (async (url: string) => {
      const params = new URL(url).searchParams;
      asked.push(params);
      return Response.json(
        params.has("vehicle.trim") ? bmwAnswer : { total: 0, data: [] },
      );
    }) as typeof fetch;
    const result = await findCars(
      { make: "BMW", model: "430i", zip: "47901", radius: 50, start: 0 },
      "KEY",
      autodev,
    );
    expect(asked.map((params) => params.get("vehicle.model"))).toEqual([
      "430i*",
      null,
    ]);
    expect(asked[1].get("vehicle.trim")).toBe("430i*");
    expect(result).toMatchObject({ total: 2 });
    expect("cars" in result && result.cars.map((car) => car.trim)).toEqual([
      "430i xDrive",
      "430i",
    ]);
  });

  it("finds nothing when auto.dev ignores a trim that matches nothing", async () => {
    const autodev = (async (url: string) =>
      Response.json(
        new URL(url).searchParams.has("vehicle.trim")
          ? { total: 2, data: answer.data }
          : { total: 0, data: [] },
      )) as typeof fetch;
    const result = await findCars(
      { make: "Toyota", model: "Nope", zip: "47901", radius: 50, start: 0 },
      "KEY",
      autodev,
    );
    expect(result).toEqual({ total: 0, cars: [] });
  });

  it("asks only once when the model matches", async () => {
    let calls = 0;
    const autodev = (async () => {
      calls++;
      return Response.json(answer);
    }) as typeof fetch;
    await findCars(parseFindQuery(camrySearch) as never, "KEY", autodev);
    expect(calls).toBe(1);
  });

  it("sends the key in a header, never in the address", async () => {
    let seen: { url: string; auth: string | null } | undefined;
    const recording = (async (url: string, init?: RequestInit) => {
      seen = {
        url,
        auth: new Headers(init?.headers).get("Authorization"),
      };
      return Response.json(answer);
    }) as typeof fetch;
    await findCars(parseFindQuery(camrySearch) as never, "SECRET", recording);
    expect(seen?.auth).toBe("Bearer SECRET");
    expect(seen?.url).not.toContain("SECRET");
  });

  it("keeps listings with a price and miles, with the dealer and an https link only", () => {
    const { total, cars } = parseListings(answer);
    expect(total).toBe(2);
    expect(cars.map((car) => car.id)).toEqual([
      "4T1B11HK5KU000001",
      "4T1B11HK5HU000003",
    ]);
    expect(cars[0]).toMatchObject({
      year: 2019,
      trim: "SE",
      price: 21500,
      miles: 38000,
      dealerName: "Example Toyota",
      city: "Lafayette",
      bodyType: "Sedan",
      latitude: 40.42,
      longitude: -86.88,
      listingUrl: "https://dealer.example/camry-1",
      photo: "https://photos.example/1.jpg",
    });
    expect(cars[1].listingUrl).toBeUndefined();
    // [0, 0] means auto.dev doesn't know where the dealer is, not a spot off Africa.
    expect(cars[1].latitude).toBeUndefined();
    expect(cars[1].longitude).toBeUndefined();
  });

  it("says plainly when the key is wrong, without passing the key along", async () => {
    const rejecting = (async () =>
      new Response("", { status: 401 })) as typeof fetch;
    const result = await findCars(
      parseFindQuery(camrySearch) as never,
      "SECRET",
      rejecting,
    );
    expect(result).toEqual({
      error:
        "auto.dev didn't accept the API key. Check AUTODEV_API_KEY in .env.",
      status: 502,
    });
    expect(JSON.stringify(result)).not.toContain("SECRET");
  });
});

describe("Car photos", () => {
  it("needs only a make and model, with the year optional", () => {
    expect(
      parsePhotoQuery(new URLSearchParams({ make: "Ferrari", model: "296" })),
    ).toEqual({ make: "Ferrari", model: "296", year: undefined });
    expect(
      parsePhotoQuery(
        new URLSearchParams({ make: "BMW", model: "330i", year: "2019" }),
      ),
    ).toEqual({ make: "BMW", model: "330i", year: 2019 });
    expect(
      parsePhotoQuery(new URLSearchParams({ make: "BMW", model: "" })),
    ).toEqual({ error: "Pick a model." });
  });

  it("tries looser matches until a listing has a photo, never sending a ZIP or price", async () => {
    const asked: URLSearchParams[] = [];
    const autodev = (async (url: string) => {
      const params = new URL(url).searchParams;
      asked.push(params);
      // Only "296*" as a model matches, like Ferrari's "296 GTB".
      return Response.json(
        params.get("vehicle.model") === "296*"
          ? {
              data: [
                {
                  vehicle: { model: "296 GTB" },
                  retailListing: {
                    primaryImage: "http://insecure.example/1.jpg",
                  },
                },
                {
                  vehicle: { model: "296 GTB" },
                  retailListing: {
                    primaryImage: "https://photos.example/296.jpg",
                  },
                },
              ],
            }
          : { data: [] },
      );
    }) as typeof fetch;
    const result = await findCarPhoto(
      { make: "Ferrari", model: "296", year: 2025 },
      "KEY",
      autodev,
    );
    expect(result).toEqual({ photo: "https://photos.example/296.jpg" });
    expect(asked).toHaveLength(2);
    expect(asked[0].get("vehicle.model")).toBe("296");
    expect(asked[0].get("vehicle.year")).toBe("2025");
    for (const params of asked) {
      expect(params.has("zip")).toBe(false);
      expect(params.has("retailListing.price")).toBe(false);
    }
  });

  it("answers with no photo when nothing matches, even when auto.dev ignores the trim", async () => {
    // Like auto.dev for a trim that matches nothing: every car of the make.
    const everyBmw = (async () =>
      Response.json({
        data: [
          {
            vehicle: { model: "X7", trim: "xDrive40i" },
            retailListing: { primaryImage: "https://photos.example/x7.jpg" },
          },
        ],
      })) as typeof fetch;
    expect(
      await findCarPhoto(
        { make: "BMW", model: "Nope", year: 2019 },
        "KEY",
        everyBmw,
      ),
    ).toEqual({ photo: null });
    const empty = (async () => Response.json({ data: [] })) as typeof fetch;
    expect(
      await findCarPhoto(
        { make: "BMW", model: "Nope", year: 2019 },
        "KEY",
        empty,
      ),
    ).toEqual({ photo: null });
  });
});

describe("Scores against similar listings", () => {
  /** A pretend auto.dev that counts listings by the filters asked for. */
  function countingAutodev(totals: (params: URLSearchParams) => number) {
    const asked: URLSearchParams[] = [];
    const autodev = (async (url: string) => {
      const params = new URL(url).searchParams;
      asked.push(params);
      if (params.get("limit") === "5")
        return Response.json({
          data: [{ vehicle: { model: "4 Series", trim: "430i xDrive" } }],
        });
      return Response.json({ total: totals(params), data: [] });
    }) as typeof fetch;
    return { asked, autodev };
  }
  const bmw = {
    make: "BMW",
    model: "430i",
    year: 2019,
    miles: 98997,
    price: 16988,
    zip: "47901",
    body: "coupe",
  };

  it("scores price against nearby same-style cars a year either side with similar miles", async () => {
    const { asked, autodev } = countingAutodev((params) => {
      const price = params.get("retailListing.price");
      if (params.has("retailListing.miles") && price === "16989-100000000")
        return 6;
      if (params.has("retailListing.miles")) return 20;
      if (
        params.get("retailListing.miles") === null &&
        params.get("vehicle.year") === "2018-2020"
      )
        return 40;
      return 100;
    });
    const scores = await findMarketScores(bmw, "KEY", autodev);
    // 6 of 20 ask more: 1 + 9 × 0.3 = 3.7 → 4.
    expect(scores).toMatchObject({
      price: { score: 4, listings: 20, radius: 100 },
    });
    const priceAsk = asked.find((params) => params.has("retailListing.miles"))!;
    expect(Object.fromEntries(priceAsk)).toMatchObject({
      "vehicle.make": "BMW",
      "vehicle.trim": "430i*",
      "vehicle.year": "2018-2020",
      "retailListing.miles": "73997-123997",
      "vehicle.style": "*Coupe",
      zip: "47901",
      distance: "100",
    });
  });

  it("scores mileage 1–10 against the same model a year either side: 10 for the fewest miles", async () => {
    const mileageScore = async (moreMiles: number) => {
      const { autodev } = countingAutodev((params) => {
        if (params.has("retailListing.price")) return 20;
        // Of 40 nearby 2018–2020 430i's, `moreMiles` have more miles than this car.
        return params.get("retailListing.miles") === "98998-100000000"
          ? moreMiles
          : 40;
      });
      const scores = await findMarketScores(bmw, "KEY", autodev);
      return "mileage" in scores ? scores.mileage : undefined;
    };
    expect(await mileageScore(40)).toMatchObject({
      score: 10,
      listings: 40,
      radius: 100,
      beaten: 40,
      similar: { years: [2018, 2020] },
    });
    expect(await mileageScore(20)).toMatchObject({ score: 6 });
    expect(await mileageScore(10)).toMatchObject({ score: 3 });
    expect(await mileageScore(0)).toMatchObject({ score: 1 });
  });

  it("asks for mileage within the same model a year either side, nearby", async () => {
    const { asked, autodev } = countingAutodev(() => 40);
    await findMarketScores(bmw, "KEY", autodev);
    const mileageAsk = asked.find(
      (params) => params.get("retailListing.miles") === "98998-100000000",
    )!;
    expect(Object.fromEntries(mileageAsk)).toMatchObject({
      "vehicle.trim": "430i*",
      "vehicle.year": "2018-2020",
      zip: "47901",
      distance: "100",
    });
    expect(mileageAsk.has("vehicle.style")).toBe(false);
  });

  it("looks up to 300 miles away, then says how few it found", async () => {
    const { asked, autodev } = countingAutodev((params) =>
      params.has("retailListing.miles") ? 3 : 50,
    );
    const scores = await findMarketScores(bmw, "KEY", autodev);
    expect(scores).toMatchObject({
      price: { score: null, listings: 3, radius: 300 },
    });
    expect(asked.some((params) => params.get("distance") === "300")).toBe(true);
  });

  it("doesn't count other models when auto.dev drops the trim filter", async () => {
    const autodev = (async (url: string) => {
      const params = new URL(url).searchParams;
      const ours = { vehicle: { model: "4 Series", trim: "430i" } };
      const m850i = { vehicle: { model: "8 Series", trim: "M850i xDrive" } };
      if (params.get("limit") === "5")
        return Response.json({ total: 500, data: [ours] });
      // Asking more than $25,000: no 430i does, so auto.dev sends other BMW coupes.
      if (params.get("retailListing.price") === "25001-100000000")
        return Response.json({ total: 14, data: [m850i, m850i] });
      return Response.json({ total: 10, data: [ours, ours] });
    }) as typeof fetch;
    const scores = await findMarketScores(
      { ...bmw, price: 25000 },
      "KEY",
      autodev,
    );
    // None of the 10 ask more, so it's the priciest: 1.
    expect(scores).toMatchObject({ price: { score: 1, listings: 10 } });
  });

  it("keeps scores between 1 and 10", () => {
    expect(scoreFromShare(14, 0, 10)).toBe(10);
    expect(scoreFromShare(0, 0, 10)).toBe(1);
  });

  it("gives no scores for a model auto.dev doesn't have", async () => {
    const autodev = (async () =>
      Response.json({
        data: [{ vehicle: { model: "X7", trim: "xDrive40i" } }],
      })) as typeof fetch;
    expect(
      await findMarketScores({ ...bmw, model: "Nope" }, "KEY", autodev),
    ).toEqual({
      price: { score: null, listings: 0, radius: null },
      mileage: { score: null, listings: 0, radius: null },
    });
  });
});

describe("Listing facts", () => {
  it("reads one car's drivetrain and seats from its listing by VIN", async () => {
    let asked = "";
    const autodev = (async (url: string) => {
      asked = url;
      return Response.json({
        data: { vehicle: { drivetrain: "AWD", seats: 5, make: "BMW" } },
      });
    }) as typeof fetch;
    expect(await findListingFacts("WBA4J3C57KBL07242", "KEY", autodev)).toEqual(
      { drivetrain: "AWD", seats: 5, listed: true, price: undefined },
    );
    expect(asked).toBe("https://api.auto.dev/listings/WBA4J3C57KBL07242");
  });

  it("gives the asking price today, or none once the dealer took the listing down", async () => {
    const answer = (data: object) =>
      (async () => Response.json({ data })) as typeof fetch;
    expect(
      await findListingFacts(
        "WBA63DA03TCV21978",
        "KEY",
        answer({
          vehicle: {},
          retailListing: { price: 49900 },
          removedAt: null,
        }),
      ),
    ).toMatchObject({ listed: true, price: 49900 });
    expect(
      await findListingFacts(
        "WBA63DA03TCV21978",
        "KEY",
        answer({
          vehicle: {},
          retailListing: { price: 49900 },
          removedAt: "2026-12-01 10:00:00",
        }),
      ),
    ).toMatchObject({ listed: false, price: undefined });
  });

  it("says the listing is gone when auto.dev has none", async () => {
    const gone = (async () =>
      new Response("", { status: 404 })) as typeof fetch;
    expect(await findListingFacts("WBA4J3C57KBL07242", "KEY", gone)).toEqual({
      listed: false,
    });
  });
});

describe("Why a score", () => {
  /** Listings shaped like auto.dev's, at these prices and miles. */
  const listings = [
    [17990, 48000],
    [16988, 98997],
    [21500, 61000],
    [14500, 120000],
    [500, 99000],
  ].map(([price, miles], index) => ({
    vehicle: { year: 2019, trim: "430i", model: "4 Series" },
    retailListing: {
      price,
      miles,
      dealer: `Dealer ${index}`,
      city: "Lafayette",
      state: "IN",
      vdp:
        index === 3
          ? "http://insecure.example/car"
          : `https://dealer.example/${index}`,
    },
  }));

  it("picks the listings closest to the car's price, with https dealer links and real prices only", () => {
    const examples = scoreExamples(listings, "price", 17000);
    expect(examples.map((example) => example.price)).toEqual([
      16988, 17990, 21500,
    ]);
    expect(
      examples.every((example) => example.url.startsWith("https://")),
    ).toBe(true);
    expect(examples[0]).toMatchObject({
      year: 2019,
      trim: "430i",
      miles: 98997,
      dealer: "Dealer 1",
      url: "https://dealer.example/1",
    });
  });

  it("shows different dealers before a second car from the same one", () => {
    const sameLot = [17100, 17200, 17300, 19000].map((price, index) => ({
      vehicle: { year: 2019, trim: "430i" },
      retailListing: {
        price,
        miles: 50000,
        dealer: index < 3 ? "Big Lot" : "Corner Lot",
        vdp: `https://dealer.example/${index}`,
      },
    }));
    expect(
      scoreExamples(sameLot, "price", 17000).map((example) => example.dealer),
    ).toEqual(["Big Lot", "Corner Lot", "Big Lot", "Big Lot"]);
  });

  it("gives the low, middle and high it saw, leaving out down-payment prices", () => {
    expect(seenRange(listings, "price")).toEqual({
      low: 14500,
      middle: 17990,
      high: 21500,
      from: 4,
    });
    expect(seenRange(listings, "miles")).toMatchObject({
      low: 48000,
      high: 120000,
      from: 5,
    });
  });
});

describe("price vs miles chart listings", () => {
  const listing = (
    vin: string,
    model: string,
    price: number,
    miles: number,
    vdp = `https://dealer.example/${vin}`,
  ) => ({
    vin,
    vehicle: { year: 2019, make: "Toyota", model, trim: "SE" },
    retailListing: { price, miles, dealer: "Prairie Toyota", vdp },
  });

  it("keeps this model's listings with a real price, once each, with their dealer link", () => {
    const points = chartPoints(
      [
        listing("VIN1", "Camry", 18_000, 40_000),
        listing("VIN1", "Camry", 18_000, 40_000), // the same car twice
        listing("VIN2", "Corolla", 15_000, 30_000), // another model
        listing("VIN3", "Camry", 500, 30_000), // a down payment, not a price
        listing("VIN4", "Camry Hybrid", 21_000, 20_000, "http://plain.example"),
      ],
      "Camry",
      "model",
    );
    expect(points).toEqual([
      expect.objectContaining({
        price: 18_000,
        miles: 40_000,
        url: "https://dealer.example/VIN1",
      }),
      // Plain http links are dropped, but the car still shows.
      expect.objectContaining({ price: 21_000, url: undefined }),
    ]);
  });

  it("leaves the saved car itself off, since it's the orange dot", () => {
    const points = chartPoints(
      [
        listing("MINE", "Camry", 18_500, 42_000),
        listing("OTHER", "Camry", 17_000, 30_000),
      ],
      "Camry",
      "model",
      "MINE",
    );
    expect(points.map((p) => p.price)).toEqual([17_000]);
  });
});

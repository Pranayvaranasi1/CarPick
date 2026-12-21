import { describe, expect, it, vi } from "vitest";
import {
  betterRefs,
  CARDOG_VERSION,
  cardogUrl,
  findCarsOnCardog,
  parseCardogListings,
  parseCardogQuery,
  refKey,
} from "./cardog";

const camrySearch = new URLSearchParams({
  make: "Toyota",
  model: "Camry",
  zip: "47901",
  radius: "25",
  lat: "40.4167",
  lng: "-86.8753",
});

const query = {
  make: "Toyota",
  model: "Camry",
  zip: "47901",
  radius: 25,
  start: 0,
  lat: 40.4167,
  lng: -86.8753,
};

/** Shaped like Cardog's documented search answer, with made-up listings. */
function listing(overrides: Record<string, unknown> = {}) {
  return {
    id: "lst_1",
    vin: "4T1B11HK5KU000001",
    price: 21500,
    currency: "USD",
    odometer: 38000,
    year: 2019,
    make: "Toyota",
    model: "Camry",
    trim: "SE",
    makeRef: "make:toyota",
    modelRef: "model:toyota/camry",
    media: [{ url: "https://img.example.com/camry.jpg" }],
    daysListed: 5,
    distanceKm: 16.09344,
    ...overrides,
  };
}

function reply(body: unknown, status = 200, credits?: number) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      "Content-Type": "application/json",
      ...(credits === undefined
        ? {}
        : { "X-Credits-Remaining": String(credits) }),
    },
  });
}

describe("Cardog search", () => {
  it("accepts a search with the ZIP's coordinates, and refuses one without them", () => {
    expect(parseCardogQuery(camrySearch)).toEqual(query);
    const noSpot = new URLSearchParams(camrySearch);
    noSpot.delete("lat");
    expect(parseCardogQuery(noSpot)).toEqual({
      error: "Couldn't find where that ZIP code is. Check it.",
    });
    const wrongZip = new URLSearchParams(camrySearch);
    wrongZip.set("zip", "4790");
    expect(parseCardogQuery(wrongZip)).toEqual({
      error: "Enter a 5-digit ZIP code.",
    });
  });

  it("turns names into Cardog's keys", () => {
    expect(refKey("Toyota")).toBe("toyota");
    expect(refKey("CR-V")).toBe("cr-v");
    expect(refKey("Model Y")).toBe("model-y");
    expect(refKey("Mercedes-Benz")).toBe("mercedes-benz");
    expect(refKey("Citroën")).toBe("citroen");
  });

  it("asks for one page of 20 around the spot, with the radius in km", () => {
    const url = new URL(
      cardogUrl(
        { ...query, start: 20 },
        { make: "make:toyota", model: "model:toyota/camry" },
      ),
    );
    expect(url.origin + url.pathname).toBe(
      "https://api.cardog.app/v2/listings/search",
    );
    expect(Object.fromEntries(url.searchParams)).toEqual({
      make: "make:toyota",
      model: "model:toyota/camry",
      lat: "40.4167",
      lng: "-86.8753",
      radius: "40",
      limit: "20",
      page: "2",
    });
  });

  it("keeps US-dollar listings with a price, miles and year, in the page's shape", () => {
    const result = parseCardogListings(
      {
        listings: [
          listing(),
          listing({ vin: "CAD1", currency: "CAD" }),
          listing({ vin: "NOMILES", odometer: null }),
          listing({ vin: "BADPHOTO", media: [{ url: "http://x.example" }] }),
        ],
      },
      0,
    );
    expect(result.more).toBe(false);
    expect(result.total).toBe(2);
    expect(result.cars[0]).toEqual({
      id: "4T1B11HK5KU000001",
      vin: "4T1B11HK5KU000001",
      year: 2019,
      make: "Toyota",
      model: "Camry",
      trim: "SE",
      price: 21500,
      miles: 38000,
      distance: 10,
      photo: "https://img.example.com/camry.jpg",
      daysListed: 5,
      bodyType: undefined,
      dealerName: undefined,
      city: undefined,
      state: undefined,
      zip: undefined,
      listingUrl: undefined,
    });
    expect(result.cars[1].photo).toBeUndefined();
  });

  it("says another page may follow when a full page comes back", () => {
    const full = Array.from({ length: 20 }, (_, i) =>
      listing({ vin: `VIN${i}` }),
    );
    const result = parseCardogListings({ listings: full }, 20);
    expect(result.more).toBe(true);
    expect(result.total).toBe(41);
  });

  it("sends the key and version in headers, never in the address, and passes on credits left", async () => {
    const fetchFn = vi.fn(async () =>
      reply({ listings: [listing()] }, 200, 49),
    );
    const result = await findCarsOnCardog(query, "secret-key", fetchFn);
    expect(result).toMatchObject({ total: 1, more: false, creditsLeft: 49 });
    const [url, init] = fetchFn.mock.calls[0] as unknown as [
      string,
      RequestInit,
    ];
    expect(url).not.toContain("secret-key");
    expect(init.headers).toEqual({
      "x-api-key": "secret-key",
      "Cardog-Version": CARDOG_VERSION,
    });
  });

  it("tries Cardog's suggested model once when the typed one isn't a key there", async () => {
    const fetchFn = vi
      .fn()
      .mockResolvedValueOnce(
        reply(
          {
            code: "unknown_entity_refs",
            message: "Unknown entity refs: model:chevrolet/silverado",
            suggestions: [
              {
                invalid: "model:chevrolet/silverado",
                nearest: [
                  {
                    ref: "model:chevrolet/silverado-1500",
                    name: "Silverado 1500",
                  },
                ],
              },
            ],
          },
          400,
        ),
      )
      .mockResolvedValueOnce(
        reply({
          listings: [listing({ make: "Chevrolet", model: "Silverado 1500" })],
        }),
      );
    const result = await findCarsOnCardog(
      { ...query, make: "Chevrolet", model: "Silverado" },
      "key",
      fetchFn as typeof fetch,
    );
    expect(fetchFn).toHaveBeenCalledTimes(2);
    expect(String(fetchFn.mock.calls[1][0])).toContain(
      "model=model%3Achevrolet%2Fsilverado-1500",
    );
    expect(result).toMatchObject({ total: 1 });
  });

  it("shows no listings, without a second request, when no suggestion is the typed model", async () => {
    const fetchFn = vi.fn(async () =>
      reply(
        {
          code: "unknown_entity_refs",
          suggestions: [
            {
              invalid: "model:toyota/camri",
              nearest: [{ ref: "model:toyota/corolla", name: "Corolla" }],
            },
          ],
        },
        400,
      ),
    );
    const result = await findCarsOnCardog(
      { ...query, model: "Camri" },
      "key",
      fetchFn,
    );
    expect(fetchFn).toHaveBeenCalledTimes(1);
    expect(result).toEqual({ total: 0, more: false, cars: [] });
  });

  it("carries a corrected make into the model's key", () => {
    expect(
      betterRefs(
        {
          suggestions: [
            {
              invalid: "make:vw",
              nearest: [{ ref: "make:volkswagen", name: "Volkswagen" }],
            },
          ],
        },
        { make: "make:vw", model: "model:vw/jetta" },
        { make: "Volkswagen", model: "Jetta" },
      ),
    ).toEqual({ make: "make:volkswagen", model: "model:volkswagen/jetta" });
  });

  it("explains a used-up month, a refused key, a busy minute and an outage", async () => {
    const ask = (response: Response | Error) =>
      findCarsOnCardog(query, "key", (async () => {
        if (response instanceof Error) throw response;
        return response;
      }) as typeof fetch);
    expect(await ask(reply({ code: "insufficient_credits" }, 402))).toEqual({
      error:
        "This month's free listing searches are used up. They come back at the start of next month.",
      status: 402,
    });
    expect(await ask(reply({ code: "unauthorized" }, 401))).toMatchObject({
      error: "Cardog didn't accept the API key. Check CARDOG_API_KEY.",
    });
    expect(await ask(reply({ code: "rate_limited" }, 429))).toMatchObject({
      status: 429,
    });
    expect(await ask(new Error("offline"))).toEqual({
      error: "Couldn't reach Cardog. Try again.",
      status: 502,
    });
    expect(await ask(reply({ code: "internal_error" }, 500))).toEqual({
      error: "Cardog answered 500. Try again.",
      status: 502,
    });
  });
});

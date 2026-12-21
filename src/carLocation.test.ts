import { describe, expect, it } from "vitest";
import { findPlace, resolveLocation, withLocation } from "./carLocation";
import { Listing } from "./listing";

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), { status });
}

describe("findPlace", () => {
  it("turns a city into a spot on the map, keeping what the user typed", async () => {
    let requested = "";
    const fakeFetch = (async (url: string) => {
      requested = url;
      return jsonResponse([
        {
          lat: "40.4167",
          lon: "-86.8753",
          display_name: "Lafayette, Tippecanoe County, Indiana",
        },
      ]);
    }) as typeof fetch;

    expect(await findPlace("  Lafayette, IN ", fakeFetch)).toEqual({
      label: "Lafayette, IN",
      lat: 40.4167,
      lon: -86.8753,
    });
    expect(requested.startsWith("https://")).toBe(true);
    expect(requested).toContain("countrycodes=us");
    expect(requested).toContain(encodeURIComponent("Lafayette, IN"));
  });

  it("searches a ZIP code as a postal code, not as any place with those digits", async () => {
    let requested = "";
    const fakeFetch = (async (url: string) => {
      requested = url;
      return jsonResponse([{ lat: "40.4167", lon: "-86.8753" }]);
    }) as typeof fetch;

    expect(await findPlace("47901", fakeFetch)).toEqual({
      label: "47901",
      lat: 40.4167,
      lon: -86.8753,
    });
    expect(requested).toContain("postalcode=47901");
    expect(requested).toContain("countrycodes=us");
  });

  it("returns null when no place matches", async () => {
    const fakeFetch = (async () => jsonResponse([])) as typeof fetch;
    expect(await findPlace("Nowhereville", fakeFetch)).toBeNull();
  });

  it("fails clearly when the lookup service is down", async () => {
    const fakeFetch = (async () => jsonResponse([], 503)) as typeof fetch;
    await expect(findPlace("Chicago, IL", fakeFetch)).rejects.toThrow("503");
  });
});

describe("withLocation", () => {
  it("places the car without changing anything else about it", () => {
    const civic = new Listing(
      "a",
      "Honda",
      "Civic",
      2018,
      13500,
      62000,
      undefined,
      14000,
    );
    const placed = withLocation(civic, {
      label: "47901",
      lat: 40.4,
      lon: -86.9,
    });
    expect(placed.location).toEqual({ label: "47901", lat: 40.4, lon: -86.9 });
    expect(placed.targetPrice).toBe(14000);
    expect(placed.title).toBe("2018 Honda Civic");
  });
});

describe("resolveLocation", () => {
  const lafayette = { label: "Lafayette, IN", lat: 40.4, lon: -86.9 };
  const failIfCalled = (async () => {
    throw new Error("should not look anything up");
  }) as typeof fetch;

  it("treats a blank field as no location, so clearing it takes the car off the map", async () => {
    expect(await resolveLocation("  ", lafayette, failIfCalled)).toEqual({
      location: undefined,
    });
  });

  it("keeps the current spot without looking it up again when the text is unchanged", async () => {
    expect(
      await resolveLocation("Lafayette, IN", lafayette, failIfCalled),
    ).toEqual({ location: lafayette });
  });

  it("looks up a new place", async () => {
    const fakeFetch = (async () =>
      jsonResponse([{ lat: "41.75", lon: "-88.15" }])) as typeof fetch;
    expect(
      await resolveLocation("Naperville, IL", lafayette, fakeFetch),
    ).toEqual({
      location: { label: "Naperville, IL", lat: 41.75, lon: -88.15 },
    });
  });

  it("explains when a place can't be found or the service is down", async () => {
    const empty = (async () => jsonResponse([])) as typeof fetch;
    const down = (async () => jsonResponse([], 503)) as typeof fetch;
    expect(await resolveLocation("Zzqx", undefined, empty)).toEqual({
      error: expect.stringContaining("Couldn't find that ZIP code"),
    });
    expect(await resolveLocation("Chicago", undefined, down)).toEqual({
      error: expect.stringContaining("Couldn't reach the map service"),
    });
  });
});

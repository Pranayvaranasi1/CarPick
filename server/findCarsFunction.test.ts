import { afterEach, describe, expect, it, vi } from "vitest";
import { onRequestGet } from "../functions/api/find-cars.ts";

const search =
  "https://preview.example.pages.dev/api/find-cars?make=Toyota&model=Camry&zip=47901&radius=25&start=0&lat=40.4167&lng=-86.8753";

afterEach(() => vi.unstubAllGlobals());

describe("Find cars on the hosted site (Pages Function)", () => {
  it("says it isn't set up, without asking Cardog, when the key secret is missing", async () => {
    const fetchFn = vi.fn();
    vi.stubGlobal("fetch", fetchFn);
    const response = await onRequestGet({
      request: new Request(search),
      env: {},
    });
    expect(response.status).toBe(500);
    expect(fetchFn).not.toHaveBeenCalled();
  });

  it("refuses a bad search before spending a credit", async () => {
    const fetchFn = vi.fn();
    vi.stubGlobal("fetch", fetchFn);
    const response = await onRequestGet({
      request: new Request(search.replace("zip=47901", "zip=abc")),
      env: { CARDOG_API_KEY: "key" },
    });
    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({
      error: "Enter a 5-digit ZIP code.",
    });
    expect(fetchFn).not.toHaveBeenCalled();
  });

  it("answers with Cardog's listings as JSON that isn't cached", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(
        async () =>
          new Response(
            JSON.stringify({
              listings: [
                {
                  id: "l1",
                  vin: "4T1B11HK5KU000001",
                  price: 21500,
                  currency: "USD",
                  odometer: 38000,
                  year: 2019,
                  make: "Toyota",
                  model: "Camry",
                },
              ],
            }),
            { status: 200 },
          ),
      ),
    );
    const response = await onRequestGet({
      request: new Request(search),
      env: { CARDOG_API_KEY: "key" },
    });
    expect(response.status).toBe(200);
    expect(response.headers.get("Cache-Control")).toBe("no-store");
    expect(await response.json()).toMatchObject({
      total: 1,
      cars: [{ vin: "4T1B11HK5KU000001", price: 21500 }],
    });
  });
});

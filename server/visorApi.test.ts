import { describe, expect, it } from "vitest";
import { onRequestGet } from "../functions/api/[[route]].ts";
import {
  answerFromVisor,
  fromCarPick,
  MISSING_VISOR_KEY,
  VisitorLimit,
} from "./visorApi.ts";

const emptyPage = {
  data: [],
  pagination: { limit: 20, offset: 0, total: 0, next_offset: null },
  meta: {},
};

/** A fake Visor that counts requests. */
function fakeVisor() {
  let calls = 0;
  const fetchFn = (async () => {
    calls++;
    return Response.json(emptyPage);
  }) as typeof fetch;
  return { fetchFn, calls: () => calls };
}

const site = "https://visor.carpick-app.pages.dev";

describe("CarPick's API from Visor", () => {
  it("answers each route, and checks the request before spending a request", async () => {
    const visor = fakeVisor();
    const ask = (path: string) =>
      answerFromVisor(new URL(path, site), "k", visor.fetchFn);
    expect(
      await ask("/api/find-cars?make=BMW&model=X4&zip=08873&radius=25&start=0"),
    ).toEqual({ status: 200, body: { total: 0, cars: [] } });
    expect(await ask("/api/listing-facts?vin=5UX33DT04N9K12345")).toEqual({
      status: 200,
      body: { listed: false },
    });
    expect(visor.calls()).toBe(2);
    expect(
      await ask("/api/find-cars?make=BMW&model=X4&zip=abc&radius=25"),
    ).toEqual({
      status: 400,
      body: { error: "Enter a 5-digit ZIP code." },
    });
    expect((await ask("/api/listing-facts?vin=nope")).status).toBe(400);
    expect((await ask("/api/market-scores?make=BMW")).status).toBe(400);
    expect((await ask("/api/anything-else")).status).toBe(404);
    expect(visor.calls()).toBe(2);
  });

  it("says how to add the key when there's none", async () => {
    expect(
      await answerFromVisor(new URL("/api/find-cars", site), "", fetch),
    ).toEqual({ status: 500, body: { error: MISSING_VISOR_KEY } });
  });
});

describe("Who may call it", () => {
  const request = (headers: Record<string, string>) =>
    new Request(`${site}/api/find-cars`, { headers });

  it("lets CarPick's own pages in and keeps other sites and bare scripts out", () => {
    expect(fromCarPick(request({ "Sec-Fetch-Site": "same-origin" }))).toBe(
      true,
    );
    expect(fromCarPick(request({ "Sec-Fetch-Site": "cross-site" }))).toBe(
      false,
    );
    expect(fromCarPick(request({ "Sec-Fetch-Site": "none" }))).toBe(false);
    expect(fromCarPick(request({ Referer: `${site}/` }))).toBe(true);
    expect(
      fromCarPick(request({ Referer: "https://elsewhere.example/" })),
    ).toBe(false);
    expect(fromCarPick(request({}))).toBe(false);
  });

  it("limits each visitor to 40 requests in ten minutes", () => {
    const limit = new VisitorLimit(40, 600_000);
    for (let i = 0; i < 40; i++) expect(limit.allow("1.2.3.4", i)).toBe(true);
    expect(limit.allow("1.2.3.4", 41)).toBe(false);
    expect(limit.allow("5.6.7.8", 41)).toBe(true);
    expect(limit.allow("1.2.3.4", 600_001)).toBe(true);
  });
});

describe("The preview's Cloudflare Function", () => {
  it("refuses requests from outside CarPick, without asking Visor, and is never indexed", async () => {
    const response = await onRequestGet({
      request: new Request(`${site}/api/find-cars?make=BMW`),
      env: { VISOR_API_KEY: "k" },
    });
    expect(response.status).toBe(403);
    expect(response.headers.get("X-Robots-Tag")).toBe("noindex, nofollow");
    expect(response.headers.get("Cache-Control")).toBe("no-store");
  });

  it("says the key is missing when the secret isn't set", async () => {
    const response = await onRequestGet({
      request: new Request(
        `${site}/api/find-cars?make=BMW&model=X4&zip=08873&radius=25`,
        { headers: { "Sec-Fetch-Site": "same-origin" } },
      ),
      env: {},
    });
    expect(response.status).toBe(500);
    expect(await response.json()).toEqual({ error: MISSING_VISOR_KEY });
  });
});

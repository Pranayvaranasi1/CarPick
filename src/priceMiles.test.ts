import { describe, expect, it } from "vitest";
import { Listing } from "./listing";
import {
  chartLayout,
  fetchPriceMiles,
  isBetter,
  niceTicks,
  shortNumber,
  type ChartPoint,
} from "./priceMiles";

const point = (price: number, miles: number): ChartPoint => ({
  year: 2019,
  price,
  miles,
  url: "https://dealer.example/car",
});

describe("price vs miles chart", () => {
  const mine = { price: 18_500, miles: 42_000 };

  it("marks only listings that cost less and have fewer miles", () => {
    expect(isBetter(point(17_000, 30_000), mine)).toBe(true);
    expect(isBetter(point(17_000, 50_000), mine)).toBe(false); // cheaper, more miles
    expect(isBetter(point(20_000, 30_000), mine)).toBe(false); // fewer miles, pricier
    // The same price or miles isn't better.
    expect(isBetter(point(18_500, 30_000), mine)).toBe(false);
    expect(isBetter(point(17_000, 42_000), mine)).toBe(false);
  });

  it("counts the green dots and puts every dot and the saved car inside the plot", () => {
    const points = [
      point(17_000, 30_000),
      point(16_000, 25_000),
      point(21_000, 12_000),
      point(15_500, 80_000),
    ];
    const layout = chartLayout(mine, points);
    expect(layout.betterCount).toBe(2);
    expect(layout.dots.filter((d) => d.better).map((d) => d.point)).toEqual([
      points[0],
      points[1],
    ]);
    for (const spot of [...layout.dots, layout.mine]) {
      expect(spot.x).toBeGreaterThanOrEqual(layout.plot.left);
      expect(spot.x).toBeLessThanOrEqual(layout.plot.right);
      expect(spot.y).toBeGreaterThanOrEqual(layout.plot.top);
      expect(spot.y).toBeLessThanOrEqual(layout.plot.bottom);
    }
  });

  it("puts fewer miles to the left and cheaper cars lower", () => {
    const layout = chartLayout(mine, [point(17_000, 30_000)]);
    const [dot] = layout.dots;
    expect(dot.x).toBeLessThan(layout.mine.x);
    expect(dot.y).toBeGreaterThan(layout.mine.y); // lower on screen = bigger y
  });

  it("still draws when every car has the same price and miles", () => {
    const layout = chartLayout(mine, [point(18_500, 42_000)]);
    expect(Number.isFinite(layout.mine.x)).toBe(true);
    expect(Number.isFinite(layout.mine.y)).toBe(true);
    expect(layout.betterCount).toBe(0);
  });

  it("labels the axes with round numbers", () => {
    expect(niceTicks(12_000, 80_000)).toEqual([
      0, 20_000, 40_000, 60_000, 80_000,
    ]);
    // Five round labels that cover every car, $2k apart.
    expect(niceTicks(15_500, 21_000)).toEqual([
      14_000, 16_000, 18_000, 20_000, 22_000,
    ]);
    expect(shortNumber(18_000)).toBe("18k");
    expect(shortNumber(2_500)).toBe("2.5k");
    expect(shortNumber(1_200_000)).toBe("1.2M");
    expect(shortNumber(0)).toBe("0");
  });
});

describe("price vs miles chart without CarPick's server", () => {
  const camry = new Listing("car-1", "Toyota", "Camry", 2019, 21500, 38000);

  it("says live dealer listings are coming soon when the site answers with its own page", async () => {
    const staticHost = (async () =>
      new Response("<!doctype html>", {
        status: 200,
        headers: { "Content-Type": "text/html" },
      })) as typeof fetch;
    expect(await fetchPriceMiles(camry, staticHost)).toEqual({
      error: "Live dealer listings are coming soon.",
    });
  });

  it("passes on the server's own message when it sends one", async () => {
    const noKey = (async () =>
      Response.json(
        { error: "Dealer listings aren't set up." },
        { status: 503 },
      )) as typeof fetch;
    expect(await fetchPriceMiles(camry, noKey)).toEqual({
      error: "Dealer listings aren't set up.",
    });
  });

  it("asks to check the connection when the server can't be reached", async () => {
    const offline = (async () => {
      throw new TypeError("Failed to fetch");
    }) as typeof fetch;
    expect(await fetchPriceMiles(camry, offline)).toEqual({
      error:
        "Couldn't reach CarPick's server for dealer listings. Check your connection, then try again.",
    });
  });
});

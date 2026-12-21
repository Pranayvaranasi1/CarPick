import type { ChartPoint, PriceMiles } from "../server/autodev";
import { DEALER_DATA_COMING_SOON } from "./dealerData";
import { marketBasis } from "./findCars";
import type { Listing } from "./listing";

export type { ChartPoint, PriceMiles };

/** The saved car's own spot on the chart. */
export interface ChartCar {
  price: number;
  miles: number;
}

/** A tick on an axis: its value and where it sits, in pixels from the plot's edge. */
export interface Tick {
  value: number;
  at: number;
}

/** One similar listing placed on the chart. */
export interface PlacedDot {
  point: ChartPoint;
  x: number;
  y: number;
  /** Costs less and has fewer miles than the saved car. */
  better: boolean;
}

export interface ChartLayout {
  width: number;
  height: number;
  /** The plot area inside the axes. */
  plot: { left: number; top: number; right: number; bottom: number };
  xTicks: Tick[];
  yTicks: Tick[];
  dots: PlacedDot[];
  mine: { x: number; y: number };
  betterCount: number;
}

/** True when a listing costs less and has fewer miles than the saved car. */
export function isBetter(point: ChartPoint, car: ChartCar): boolean {
  return point.price < car.price && point.miles < car.miles;
}

/**
 * Round tick values covering low to high, about `count` of them, at steps of 1, 2, 2.5 or 5
 * times a power of ten (like 10,000 / 20,000 / 30,000).
 */
export function niceTicks(low: number, high: number, count = 5): number[] {
  if (!(high > low)) {
    const step = low === 0 ? 1 : 10 ** Math.floor(Math.log10(Math.abs(low)));
    return [low - step, low, low + step].filter((value) => value >= 0);
  }
  const rough = (high - low) / Math.max(1, count - 1);
  const power = 10 ** Math.floor(Math.log10(rough));
  const step =
    [1, 2, 2.5, 5, 10].map((m) => m * power).find((s) => s >= rough) ??
    10 * power;
  const first = Math.floor(low / step) * step;
  const ticks: number[] = [];
  for (let value = first; value <= high + step / 2; value += step)
    ticks.push(Math.round(value * 100) / 100);
  if (ticks[ticks.length - 1] < high)
    ticks.push(ticks[ticks.length - 1] + step);
  return ticks;
}

/**
 * Places the saved car and the listings on a chart `width` × `height` pixels: miles along
 * the bottom (fewer to the left), price up the side (cheaper lower). Both axes start at round
 * numbers just outside the cars, so every dot is inside.
 */
export function chartLayout(
  car: ChartCar,
  points: readonly ChartPoint[],
  width = 640,
  height = 360,
): ChartLayout {
  // Room above and to the right for the "Your car" label when it is the priciest or most-driven.
  const plot = { left: 64, top: 32, right: width - 36, bottom: height - 40 };
  const allMiles = [car.miles, ...points.map((p) => p.miles)];
  const allPrices = [car.price, ...points.map((p) => p.price)];
  const xValues = niceTicks(Math.min(...allMiles), Math.max(...allMiles));
  const yValues = niceTicks(Math.min(...allPrices), Math.max(...allPrices));
  const xLow = xValues[0];
  const xHigh = xValues[xValues.length - 1];
  const yLow = yValues[0];
  const yHigh = yValues[yValues.length - 1];
  const x = (miles: number) =>
    plot.left + ((miles - xLow) / (xHigh - xLow)) * (plot.right - plot.left);
  const y = (price: number) =>
    plot.bottom - ((price - yLow) / (yHigh - yLow)) * (plot.bottom - plot.top);
  const dots = points.map((point) => ({
    point,
    x: x(point.miles),
    y: y(point.price),
    better: isBetter(point, car),
  }));
  return {
    width,
    height,
    plot,
    xTicks: xValues.map((value) => ({ value, at: x(value) })),
    yTicks: yValues.map((value) => ({ value, at: y(value) })),
    dots,
    mine: { x: x(car.miles), y: y(car.price) },
    betterCount: dots.filter((dot) => dot.better).length,
  };
}

/** A short axis label: "$18k", "$1.2M", "40k mi". */
export function shortNumber(value: number): string {
  if (value >= 1_000_000)
    return `${Math.round(value / 100_000) / 10}M`.replace(".0M", "M");
  if (value >= 1000)
    return `${Math.round(value / 100) / 10}k`.replace(".0k", "k");
  return String(value);
}

/** Checks what CarPick's server sent back is a chart. */
function isPriceMiles(value: unknown): value is PriceMiles {
  if (typeof value !== "object" || value === null) return false;
  const v = value as Record<string, unknown>;
  return (
    Array.isArray(v.points) &&
    Array.isArray(v.years) &&
    v.points.every(
      (p) =>
        typeof p === "object" &&
        p !== null &&
        typeof (p as ChartPoint).price === "number" &&
        typeof (p as ChartPoint).miles === "number" &&
        typeof (p as ChartPoint).year === "number" &&
        ((p as ChartPoint).url === undefined ||
          (p as ChartPoint).url!.startsWith("https://")),
    )
  );
}

/**
 * Similar listings for a saved car's chart, through CarPick's server. An error says what went
 * wrong in plain words; it's the server's own message when it sent one.
 */
export async function fetchPriceMiles(
  car: Listing,
  fetchFn: typeof fetch = fetch,
): Promise<PriceMiles | { error: string }> {
  const basis = marketBasis(car);
  const query = new URLSearchParams({
    make: car.make,
    model: car.model,
    year: String(basis.year),
    miles: String(basis.mileage),
    price: String(basis.price),
    zip: basis.zip,
    // Its own listing is left off the chart, since the orange dot is that car.
    vin: car.found?.vin ?? car.vinCheck?.vin ?? "",
  });
  try {
    const response = await fetchFn(`./api/price-miles?${query}`);
    const body = (await response.json().catch(() => null)) as unknown;
    if (!response.ok) {
      const message =
        typeof body === "object" && body !== null && "error" in body
          ? String((body as { error: unknown }).error)
          : DEALER_DATA_COMING_SOON;
      return { error: message };
    }
    // A copy of CarPick without its backend answers with the page itself, not a chart.
    return isPriceMiles(body) ? body : { error: DEALER_DATA_COMING_SOON };
  } catch {
    return {
      error:
        "Couldn't reach CarPick's server for dealer listings. Check your connection, then try again.",
    };
  }
}

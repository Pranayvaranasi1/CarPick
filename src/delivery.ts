import { formatPrice } from "./format";
import type { CarLocation, Listing } from "./listing";
import { distanceMiles, NEARBY_MILES } from "./localDeals";
import { quoteTotals } from "./quote";

/** How the user would get a far-away car home, and what they typed for it. */
export interface Delivery {
  method: "ship" | "pickup";
  /** The shipping quote, in dollars. */
  shipping?: number;
  /** Miles per gallon for the drive home; the EPA highway figure when left out. */
  mpg?: number;
  /** Dollars a gallon. */
  gasPrice?: number;
  /** A plane or bus ticket to get to the car. */
  ticket?: number;
  /** A hotel night on the way. */
  hotel?: number;
}

/** A rough US average for regular gas (late 2026); the user can change it. */
export const DEFAULT_GAS_PRICE = 3.2;
/** Roads wind, so driving is usually about 15% longer than a straight line (Denver to Lafayette, IN: about 1,100 driving miles, 958 straight). */
const ROAD_FACTOR = 1.15;

/** Estimated driving miles between two places, from the straight-line distance. */
export function drivingMiles(from: CarLocation, to: CarLocation): number {
  return Math.round(distanceMiles(from, to) * ROAD_FACTOR);
}

/** Gas for a drive, in dollars, rounded to the dollar. */
export function gasCost(miles: number, mpg: number, gasPrice: number): number {
  return Math.round((miles / mpg) * gasPrice);
}

/** What getting the car home costs, and the drive's miles and gas for a pickup. */
export interface GettingHome {
  total: number;
  miles?: number;
  gas?: number;
}

/**
 * The cost of shipping the car, or of picking it up: gas for the drive home plus any ticket
 * and hotel. Null for a pickup when the drive can't be worked out (no ZIP for the car or
 * home, or no MPG).
 */
export function gettingHomeCost(
  delivery: Delivery,
  miles: number | null,
  epaMpg: number | null,
): GettingHome | null {
  if (delivery.method === "ship") return { total: delivery.shipping ?? 0 };
  const mpg = delivery.mpg ?? epaMpg;
  if (miles === null || mpg === null) return null;
  const gas = gasCost(miles, mpg, delivery.gasPrice ?? DEFAULT_GAS_PRICE);
  return {
    total: gas + (delivery.ticket ?? 0) + (delivery.hotel ?? 0),
    miles,
    gas,
  };
}

/** What a car costs to buy: the dealer's out-the-door total when quoted, else the price. */
export function buyingCost(listing: Listing): number {
  return listing.quote ? quoteTotals(listing.quote).outTheDoor : listing.price;
}

export type FarAwayVerdict =
  | { kind: "no-nearby" }
  | {
      kind: "compared";
      /** Money saved by buying the far car, after getting it home; negative costs more. */
      savings: number;
      nearby: Listing;
      nearbyMiles: number;
      text: string;
    };

/**
 * Whether a far-away car still saves money once getting it home is counted, compared with
 * the cheapest of the user's other saved cars within 50 miles of home.
 */
export function compareWithNearby(
  car: Listing,
  homeCost: number,
  listings: readonly Listing[],
  home: CarLocation,
): FarAwayVerdict {
  const nearby = listings
    .filter(
      (other) =>
        other.id !== car.id &&
        other.location !== undefined &&
        distanceMiles(home, other.location) <= NEARBY_MILES,
    )
    .sort((a, b) => buyingCost(a) - buyingCost(b))[0];
  if (nearby === undefined) return { kind: "no-nearby" };

  const nearbyMiles = Math.round(distanceMiles(home, nearby.location!));
  const priceGap = buyingCost(nearby) - buyingCost(car);
  const savings = priceGap - homeCost;
  const how = homeCost === 0 ? "" : `${formatPrice(homeCost)} to get home`;
  const start =
    priceGap > 0
      ? `The ${car.title} is ${formatPrice(priceGap)} cheaper${how ? `, but it costs ${how}` : ""}`
      : priceGap < 0
        ? `The ${car.title} is ${formatPrice(-priceGap)} more${how ? `, and it costs ${how}` : ""}`
        : `The ${car.title} costs the same${how ? `, but it costs ${how}` : ""}`;
  const versus =
    nearbyMiles < 1
      ? `the ${nearby.title} in your ZIP code`
      : `the ${nearby.title} ${nearbyMiles} ${nearbyMiles === 1 ? "mile" : "miles"} from you`;
  const end =
    savings > 0
      ? `so you'd still save ${formatPrice(savings)} compared with ${versus}.`
      : savings < 0
        ? `so it costs ${formatPrice(-savings)} more than ${versus}.`
        : `so it comes out the same as ${versus}.`;
  return {
    kind: "compared",
    savings,
    nearby,
    nearbyMiles,
    text: `${start}, ${end}`,
  };
}

/** Reads a dollar or number box: blank is undefined; otherwise a number in range, or an error. */
export function parseAmount(
  text: string,
  { min, max, label }: { min: number; max: number; label: string },
): { value: number | undefined } | { error: string } {
  const cleaned = text.replace(/[$,\s]/g, "");
  if (cleaned === "") return { value: undefined };
  const value = Number(cleaned);
  if (!/^\d+(\.\d+)?$/.test(cleaned) || value < min || value > max)
    return {
      error: `${label} should be a number from ${min} to ${max.toLocaleString("en-US")}.`,
    };
  return { value };
}

const AMOUNTS = ["shipping", "mpg", "gasPrice", "ticket", "hotel"] as const;

/** A well-formed saved delivery, so edited storage can't break the Costs tab. */
export function isDelivery(value: unknown): value is Delivery {
  if (typeof value !== "object" || value === null) return false;
  const v = value as Record<string, unknown>;
  return (
    (v.method === "ship" || v.method === "pickup") &&
    AMOUNTS.every(
      (key) =>
        v[key] === undefined ||
        (typeof v[key] === "number" && Number.isFinite(v[key]) && v[key] >= 0),
    )
  );
}

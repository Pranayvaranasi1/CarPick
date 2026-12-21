import type { CarLocation } from "./listing";
import { distanceMiles } from "./localDeals";

/** OpenStreetMap's free query service, which knows many dealerships by brand. */
const OVERPASS_API = "https://overpass-api.de/api/interpreter";
/** The free map service can be slow when it's busy, so give it a while before giving up. */
const REQUEST_TIMEOUT_MS = 35_000;
/** How far the user can ask to look, in miles. Wider searches often time out on the free service. */
export const SERVICE_RADII = [5, 15, 25] as const;
export const DEFAULT_RADIUS_MILES = 15;
const MAX_DEALERS = 8;
const METERS_PER_MILE = 1609.34;

/** A dealer or shop found on the map near the user's home. */
export interface Dealer {
  /** OpenStreetMap's id, so the same dealer isn't saved twice. */
  mapId: string;
  name: string;
  /** The town, when the map knows it. */
  city: string;
  phone: string;
  lat: number;
  lon: number;
  /** Straight-line miles from home. */
  miles: number;
}

/** A shop the user saved for one car, from the map or typed in. */
export interface Shop {
  id: string;
  name: string;
  /** Where it is, as the user knows it: a town or a ZIP code. */
  label: string;
  lat: number;
  lon: number;
  phone: string;
  /** Whether the shop told the user they can work on this car. */
  canWork: boolean;
  note: string;
  /** The day it was saved or last changed (YYYY-MM-DD). */
  date: string;
}

export const MAX_SHOPS = 20;
const MAX_NAME = 80;
const MAX_NOTE = 300;

/**
 * The map query for dealerships and repair shops tagged with this make's brand near home.
 * (Also matching by name, like "Example Audi North", made the free service time out.)
 */
export function dealerQuery(
  make: string,
  home: CarLocation,
  miles: number = DEFAULT_RADIUS_MILES,
): string {
  const brand = make.trim().replace(/[^A-Za-z0-9 -]/g, "");
  const around = `around:${Math.round(miles * METERS_PER_MILE)},${home.lat},${home.lon}`;
  return `[out:json][timeout:30];nwr["shop"~"^(car|car_repair)$"]["brand"~"^${brand}$",i](${around});out center tags 40;`;
}

/** Turns the map's answer into the closest dealers, nearest first, without repeats. */
export function parseDealers(json: unknown, home: CarLocation): Dealer[] {
  const elements = (json as { elements?: unknown[] })?.elements;
  if (!Array.isArray(elements)) return [];
  const seen = new Set<string>();
  const dealers: Dealer[] = [];
  for (const element of elements) {
    if (typeof element !== "object" || element === null) continue;
    const e = element as {
      type?: string;
      id?: number;
      lat?: number;
      lon?: number;
      center?: { lat: number; lon: number };
      tags?: Record<string, string>;
    };
    const lat = e.lat ?? e.center?.lat;
    const lon = e.lon ?? e.center?.lon;
    const name = e.tags?.name?.trim();
    if (lat === undefined || lon === undefined || !name) continue;
    const mapId = `${e.type}/${e.id}`;
    // A dealership often appears twice (as a point and a building) in the same spot. Two
    // with the same short name ("Audi") in different towns are different dealers.
    const key = `${name.toLowerCase()}@${lat.toFixed(2)},${lon.toFixed(2)}`;
    if (seen.has(mapId) || seen.has(key)) continue;
    seen.add(mapId);
    seen.add(key);
    dealers.push({
      mapId,
      name,
      city: e.tags?.["addr:city"] ?? "",
      phone: e.tags?.phone ?? e.tags?.["contact:phone"] ?? "",
      lat,
      lon,
      miles: Math.round(distanceMiles(home, { label: "", lat, lon }) * 10) / 10,
    });
  }
  return dealers.sort((a, b) => a.miles - b.miles).slice(0, MAX_DEALERS);
}

/** Asks OpenStreetMap for dealers of a make near home. */
export async function fetchDealers(
  make: string,
  home: CarLocation,
  miles: number = DEFAULT_RADIUS_MILES,
  fetchFn: typeof fetch = fetch,
): Promise<Dealer[]> {
  const response = await fetchFn(OVERPASS_API, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: `data=${encodeURIComponent(dealerQuery(make, home, miles))}`,
    signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
  });
  // Too many requests, or the server overloaded or timing out.
  if ([429, 502, 503, 504].includes(response.status)) throw new MapBusyError();
  if (!response.ok)
    throw new Error(`The map service answered ${response.status}`);
  // Map edges are slightly loose, so drop anything past the distance asked for.
  return parseDealers(await response.json(), home).filter(
    (dealer) => dealer.miles <= miles,
  );
}

/** The free map service limits how often each person can ask; this means "try again soon". */
export class MapBusyError extends Error {
  constructor() {
    super("The map service is busy");
  }
}

/** How long found dealers are remembered, so reopening the window doesn't ask the map again. */
const DEALER_CACHE_DAYS = 7;
const DEALER_CACHE_PREFIX = "carpick.dealers.";

function cacheKey(make: string, home: CarLocation, miles: number): string {
  return `${DEALER_CACHE_PREFIX}${make.trim().toLowerCase()}|${home.label}|${miles}`;
}

/** Dealers found for this make, ZIP and distance within the last week, or null. */
export function cachedDealers(
  make: string,
  home: CarLocation,
  miles: number,
  now: number = Date.now(),
): Dealer[] | null {
  try {
    const saved = JSON.parse(
      localStorage.getItem(cacheKey(make, home, miles)) ?? "null",
    ) as { at?: number; dealers?: Dealer[] } | null;
    if (!saved || typeof saved.at !== "number" || !Array.isArray(saved.dealers))
      return null;
    if (now - saved.at > DEALER_CACHE_DAYS * 24 * 60 * 60 * 1000) return null;
    return saved.dealers;
  } catch {
    return null;
  }
}

export function cacheDealers(
  make: string,
  home: CarLocation,
  miles: number,
  dealers: Dealer[],
  now: number = Date.now(),
): void {
  try {
    localStorage.setItem(
      cacheKey(make, home, miles),
      JSON.stringify({ at: now, dealers }),
    );
  } catch {
    // Not remembering them just means asking the map again next time.
  }
}

/** A shop saved from a dealer on the map. */
export function shopFromDealer(dealer: Dealer, today: string): Shop {
  return {
    id: dealer.mapId,
    name: dealer.name,
    label: dealer.city,
    lat: dealer.lat,
    lon: dealer.lon,
    phone: dealer.phone,
    canWork: false,
    note: "",
    date: today,
  };
}

/** Checks a shop the user typed in: it needs a name; the phone and note are optional. */
export function shopNameError(name: string): string | null {
  const trimmed = name.trim();
  if (trimmed === "") return "Enter the shop's name.";
  if (trimmed.length > MAX_NAME) return "Use a shorter name.";
  return null;
}

export function noteError(note: string): string | null {
  return note.length > MAX_NOTE
    ? `Keep the note under ${MAX_NOTE} characters.`
    : null;
}

/** The closest shop that said they can work on the car, or null. */
export function nearestConfirmed(
  shops: readonly Shop[] | undefined,
  home: CarLocation | null,
): { shop: Shop; miles: number | null } | null {
  const confirmed = (shops ?? []).filter((shop) => shop.canWork);
  if (confirmed.length === 0) return null;
  if (home === null) return { shop: confirmed[0], miles: null };
  const withMiles = confirmed.map((shop) => ({
    shop,
    miles:
      Math.round(
        distanceMiles(home, { label: "", lat: shop.lat, lon: shop.lon }) * 10,
      ) / 10,
  }));
  return withMiles.sort((a, b) => a.miles - b.miles)[0];
}

/** A well-formed saved list of shops, so edited storage can't break a card. */
export function isShopList(value: unknown): value is Shop[] {
  return (
    Array.isArray(value) &&
    value.length <= MAX_SHOPS &&
    value.every((item) => {
      if (typeof item !== "object" || item === null) return false;
      const v = item as Record<string, unknown>;
      return (
        typeof v.id === "string" &&
        typeof v.name === "string" &&
        shopNameError(v.name) === null &&
        typeof v.label === "string" &&
        typeof v.lat === "number" &&
        typeof v.lon === "number" &&
        Math.abs(v.lat) <= 90 &&
        Math.abs(v.lon) <= 180 &&
        typeof v.phone === "string" &&
        typeof v.canWork === "boolean" &&
        typeof v.note === "string" &&
        typeof v.date === "string"
      );
    })
  );
}

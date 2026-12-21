/**
 * Find cars on Cardog, the other listings provider (VITE_DEALER_PROVIDER=cardog). Checks the
 * search, asks Cardog for listings near the ZIP's coordinates and returns them in the same shape
 * as auto.dev's, so the page draws them the same way. It runs on a server (Vite's in
 * development, a Cloudflare Pages Function when hosted), never in the browser, so the API key
 * stays out of the page.
 *
 * Cardog's free plan has 50 credits a month and a search costs 1. Errors cost nothing, and when
 * the credits run out Cardog answers 402 until the month resets: the free plan can't be billed.
 */

import {
  parseFindQuery,
  type FindCarsQuery,
  type FoundCar,
} from "./autodev.ts";

const CARDOG_SEARCH = "https://api.cardog.app/v2/listings/search";
/** The API version CarPick was written against. Cardog keeps a dated version stable. */
export const CARDOG_VERSION = "2026-12-17";
/** Listings per page, as on auto.dev, so "Show more" works the same. Each page is 1 credit. */
export const CARDOG_PAGE_SIZE = 20;
const KM_PER_MILE = 1.609344;
const REQUEST_TIMEOUT_MS = 15_000;

/** A search near a ZIP, with the ZIP's spot (the page looks it up before asking). */
export interface CardogQuery extends FindCarsQuery {
  lat: number;
  lng: number;
}

/** A listing, as the page shows it: auto.dev's shape, plus how long Cardog has seen it. */
export interface CardogCar extends FoundCar {
  /** Whole days since Cardog first saw the listing. */
  daysListed?: number;
}

export interface CardogResult {
  /** Cardog doesn't count matches on a search, so this is a lower bound when `more` is true. */
  total: number;
  /** True when a full page came back, so there may be another. */
  more: boolean;
  cars: CardogCar[];
  /** Credits left this month, from Cardog's X-Credits-Remaining header. */
  creditsLeft?: number;
  /** TEMPORARY (remove after the preview check). */
  shape?: unknown;
}

export type CardogFailure = { error: string; status: number };

/** Checks the search typed on the page, and the ZIP's coordinates the page sent with it. */
export function parseCardogQuery(
  params: URLSearchParams,
): CardogQuery | { error: string } {
  const query = parseFindQuery(params);
  if ("error" in query) return query;
  const lat = Number(params.get("lat") ?? "x");
  const lng = Number(params.get("lng") ?? "x");
  if (
    !Number.isFinite(lat) ||
    !Number.isFinite(lng) ||
    Math.abs(lat) > 90 ||
    Math.abs(lng) > 180
  )
    return { error: "Couldn't find where that ZIP code is. Check it." };
  return { ...query, lat, lng };
}

/** Cardog's key for a name: lowercase, with dashes between words ("CR-V" → "cr-v"). */
export function refKey(name: string): string {
  return name
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

/** Cardog's search address: used and new cars of one model within the radius, one page. */
export function cardogUrl(
  query: CardogQuery,
  refs: { make: string; model: string },
): string {
  const params = new URLSearchParams({
    make: refs.make,
    model: refs.model,
    lat: query.lat.toFixed(4),
    lng: query.lng.toFixed(4),
    radius: String(Math.round(query.radius * KM_PER_MILE)),
    limit: String(CARDOG_PAGE_SIZE),
    page: String(Math.floor(query.start / CARDOG_PAGE_SIZE) + 1),
  });
  return `${CARDOG_SEARCH}?${params}`;
}

/**
 * Keeps the listings priced in US dollars with a price, mileage and year, in the page's shape.
 * A search can hold Canadian listings in CAD (and kilometres), which CarPick can't show as is.
 */
export function parseCardogListings(
  body: unknown,
  start: number,
): Omit<CardogResult, "creditsLeft"> {
  const listings = Array.isArray(record(body).listings)
    ? (record(body).listings as unknown[])
    : [];
  const cars: CardogCar[] = [];
  for (const raw of listings) {
    const l = record(raw);
    const currency = text(l.currency)?.toUpperCase();
    if (currency !== undefined && currency !== "USD") continue;
    const year = number(l.year);
    const price = number(l.price);
    const miles = number(l.odometer);
    const make = text(l.make);
    const model = text(l.model);
    const vin = text(l.vin);
    const id = vin ?? text(l.id);
    if (!id || !year || !price || miles === undefined || !make || !model)
      continue;
    const seller = record(l.seller ?? l.dealer);
    const distanceKm = number(l.distanceKm);
    const daysListed = number(l.daysListed);
    cars.push({
      id,
      vin,
      year,
      make,
      model,
      trim: text(l.trim),
      bodyType: text(l.bodyStyle) ?? text(l.bodyType),
      price,
      miles,
      dealerName: text(seller.name),
      city: text(seller.city),
      state: text(seller.state) ?? text(seller.region),
      zip: text(seller.postalCode) ?? text(seller.zip),
      distance: distanceKm === undefined ? undefined : distanceKm / KM_PER_MILE,
      listingUrl: httpsUrl(l.sourceUri) ?? httpsUrl(l.url),
      photo: firstPhoto(l.media),
      daysListed:
        daysListed !== undefined && daysListed >= 0 ? daysListed : undefined,
    });
  }
  const more = listings.length >= CARDOG_PAGE_SIZE;
  return { total: start + cars.length + (more ? 1 : 0), more, cars };
}

/** The first https photo in a listing's media, whether Cardog sends links or objects. */
function firstPhoto(media: unknown): string | undefined {
  if (!Array.isArray(media)) return undefined;
  for (const item of media) {
    const m = record(item);
    const url =
      httpsUrl(item) ??
      httpsUrl(m.url) ??
      httpsUrl(m.src) ??
      httpsUrl(m.href) ??
      httpsUrl(m.uri);
    if (url) return url;
  }
  return undefined;
}

/**
 * Asks Cardog for one page of listings. When Cardog doesn't know a make or model key ("silverado"
 * is "silverado-1500" there), its error names the nearest real ones for free, and the search is
 * tried once more with a suggestion whose name starts like the typed one. Otherwise nothing
 * matches, which the page shows as no listings.
 */
export async function findCarsOnCardog(
  query: CardogQuery,
  apiKey: string,
  fetchFn: typeof fetch = fetch,
): Promise<CardogResult | CardogFailure> {
  const makeKey = refKey(query.make);
  const refs = {
    make: `make:${makeKey}`,
    model: `model:${makeKey}/${refKey(query.model)}`,
  };
  const none = { total: 0, more: false, cars: [] };
  const ask = (asked: typeof refs) =>
    askCardog(cardogUrl(query, asked), query.start, apiKey, fetchFn);
  const first = await ask(refs);
  if (!("unknownRefs" in first)) return first;
  const fixed = betterRefs(first.unknownRefs, refs, query);
  if (fixed === undefined) return none;
  const second = await ask(fixed);
  return "unknownRefs" in second ? none : second;
}

/** The make and model refs with each unknown one swapped for its nearest match, if any fits. */
export function betterRefs(
  error: Record<string, unknown>,
  refs: { make: string; model: string },
  typed: { make: string; model: string },
): { make: string; model: string } | undefined {
  const suggestions = Array.isArray(error.suggestions) ? error.suggestions : [];
  const fixed = { ...refs };
  let changed = false;
  for (const raw of suggestions) {
    const s = record(raw);
    const invalid = text(s.invalid);
    const which =
      invalid === refs.make
        ? "make"
        : invalid === refs.model
          ? "model"
          : undefined;
    if (which === undefined || !Array.isArray(s.nearest)) continue;
    const match = s.nearest
      .map(record)
      .find((n) =>
        startsAlike(
          text(n.name) ?? text(n.ref)?.split("/").pop(),
          typed[which],
        ),
      );
    const ref = text(match?.ref);
    if (ref === undefined || !ref.startsWith(`${which}:`)) continue;
    fixed[which] = ref;
    changed = true;
  }
  if (!changed) return undefined;
  // A model's key starts with its make's, so a corrected make carries into the model.
  if (fixed.make !== refs.make && fixed.model === refs.model)
    fixed.model = `model:${fixed.make.slice("make:".length)}/${refKey(typed.model)}`;
  return fixed;
}

/** True when one name starts the other, ignoring case, spaces and dashes ("F150", "F-150 XL"). */
function startsAlike(name: string | undefined, typed: string): boolean {
  if (name === undefined) return false;
  const a = name.toLowerCase().replace(/[^a-z0-9]/g, "");
  const b = typed.toLowerCase().replace(/[^a-z0-9]/g, "");
  return b !== "" && (a.startsWith(b) || b.startsWith(a));
}

async function askCardog(
  url: string,
  start: number,
  apiKey: string,
  fetchFn: typeof fetch,
): Promise<
  CardogResult | CardogFailure | { unknownRefs: Record<string, unknown> }
> {
  let response: Response;
  try {
    response = await fetchFn(url, {
      headers: { "x-api-key": apiKey, "Cardog-Version": CARDOG_VERSION },
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });
  } catch {
    return { error: "Couldn't reach Cardog. Try again.", status: 502 };
  }
  let body: unknown;
  try {
    body = (await response.json()) as unknown;
  } catch {
    body = undefined;
  }
  if (response.status === 400 && record(body).code === "unknown_entity_refs")
    return { unknownRefs: record(body) };
  if (response.status === 401 || response.status === 403)
    return {
      error: "Cardog didn't accept the API key. Check CARDOG_API_KEY.",
      status: 502,
    };
  if (response.status === 402)
    return {
      error:
        "This month's free listing searches are used up. They come back at the start of next month.",
      status: 402,
    };
  if (response.status === 429)
    return {
      error: "Too many searches in a minute. Wait a moment and try again.",
      status: 429,
    };
  if (!response.ok || body === undefined)
    return {
      error: `Cardog answered ${response.status}. Try again.`,
      status: 502,
    };
  const left = Number(response.headers.get("X-Credits-Remaining") ?? "x");
  return {
    ...parseCardogListings(body, start),
    // TEMPORARY (remove after the preview check): the answer's shape, names only, no data.
    shape: (() => {
      const b = record(body);
      const rows = Array.isArray(b.listings) ? b.listings : [];
      const first = record(rows[0]);
      const media = Array.isArray(first.media) ? first.media[0] : undefined;
      return {
        topKeys: Object.keys(b),
        rows: rows.length,
        firstKeys: Object.keys(first),
        currencies: [...new Set(rows.map((r) => record(r).currency))],
        odometers: rows.filter((r) => typeof record(r).odometer === "number").length,
        mediaType: typeof media,
        mediaKeys: typeof media === "object" && media ? Object.keys(media) : [],
        sellerType: typeof (first.seller ?? first.dealer),
        sellerKeys: Object.keys(record(first.seller ?? first.dealer)),
        filters: b.filters,
      };
    })(),
    ...(Number.isInteger(left) && left >= 0 ? { creditsLeft: left } : {}),
  };
}

function record(value: unknown): Record<string, unknown> {
  return typeof value === "object" && value !== null
    ? (value as Record<string, unknown>)
    : {};
}

function text(value: unknown): string | undefined {
  return typeof value === "string" && value.trim() !== ""
    ? value.trim()
    : undefined;
}

function number(value: unknown): number | undefined {
  const n = typeof value === "string" ? Number(value) : value;
  return typeof n === "number" && Number.isFinite(n) ? n : undefined;
}

/** A well-formed https address, or undefined, so the page never links to anything else. */
function httpsUrl(value: unknown): string | undefined {
  if (typeof value !== "string") return undefined;
  try {
    return new URL(value).protocol === "https:" ? value : undefined;
  } catch {
    return undefined;
  }
}

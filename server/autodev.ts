/**
 * Find cars' backend: checks the search, asks auto.dev for active used-car listings near a
 * ZIP, and returns only what the page shows. It runs on CarPick's server, never in the browser,
 * so the API key stays out of the page.
 */

const AUTODEV_LISTINGS = "https://api.auto.dev/listings";
/** How far the user can pick, in miles. */
export const FIND_RADII = [10, 25, 50, 100] as const;
/** Listings per page (auto.dev's free plan gives at most 20). */
export const PAGE_SIZE = 20;
const MAX_START = 1000;
const REQUEST_TIMEOUT_MS = 15_000;

export interface FindCarsQuery {
  make: string;
  model: string;
  zip: string;
  radius: number;
  /** How many listings to skip, for "Show more". */
  start: number;
}

/** One dealer listing, as the page shows it. */
export interface FoundCar {
  id: string;
  vin?: string;
  year: number;
  make: string;
  model: string;
  trim?: string;
  bodyType?: string;
  price: number;
  miles: number;
  dealerName?: string;
  city?: string;
  state?: string;
  zip?: string;
  latitude?: number;
  longitude?: number;
  /** Miles from the searched ZIP, worked out on the page from the dealer's spot. */
  distance?: number;
  /** The dealer's own page for this car, always https. */
  listingUrl?: string;
  photo?: string;
  /** What the listing says: "AWD", "FWD", "4WD"…, and how many seats. */
  drivetrain?: string;
  seats?: number;
}

export interface FindCarsResult {
  total: number;
  cars: FoundCar[];
}

/** Checks the search typed on the page, or says what's wrong with it. */
export function parseFindQuery(
  params: URLSearchParams,
): FindCarsQuery | { error: string } {
  const make = (params.get("make") ?? "").trim();
  const model = (params.get("model") ?? "").trim();
  const zip = (params.get("zip") ?? "").trim();
  const radius = Number(params.get("radius"));
  const start = Number(params.get("start") ?? "0");
  if (!/^[\p{L}\p{N} .&'-]{1,40}$/u.test(make))
    return { error: "Pick a make." };
  if (!/^[\p{L}\p{N} .&'/+-]{1,40}$/u.test(model))
    return { error: "Type a model, like Camry." };
  if (!/^\d{5}$/.test(zip)) return { error: "Enter a 5-digit ZIP code." };
  if (!(FIND_RADII as readonly number[]).includes(radius))
    return { error: "Pick how far you'd go." };
  if (!Number.isInteger(start) || start < 0 || start > MAX_START)
    return { error: "That page of results is out of range." };
  return { make, model, zip, radius, start };
}

/**
 * auto.dev's search address for used cars near a ZIP, matching the picked model as the start
 * of the model ("Silverado" finds the "Silverado 1500" and "2500HD") or of a trim ("430i" finds
 * BMW's "430i" and "430i xDrive").
 */
export function autodevUrl(
  query: FindCarsQuery,
  matchBy: "model" | "trim" = "model",
): string {
  const params = new URLSearchParams({
    "vehicle.make": query.make,
    ...(matchBy === "model"
      ? { "vehicle.model": `${query.model}*` }
      : { "vehicle.trim": `${query.model}*` }),
    zip: query.zip,
    distance: String(query.radius),
    "retailListing.used": "true",
    limit: String(PAGE_SIZE),
    page: String(Math.floor(query.start / PAGE_SIZE) + 1),
    includes: "total",
  });
  return `${AUTODEV_LISTINGS}?${params}`;
}

/** Keeps the listings that have a price, miles and a year, in the shape the page uses. */
export function parseListings(body: unknown): FindCarsResult {
  const b = record(body);
  const listings = Array.isArray(b.data) ? b.data : [];
  const cars: FoundCar[] = [];
  for (const raw of listings) {
    const l = record(raw);
    const vehicle = record(l.vehicle);
    const retail = record(l.retailListing);
    // auto.dev gives the dealer's spot as [longitude, latitude], and [0, 0] when it doesn't know.
    const spot =
      Array.isArray(l.location) && (l.location[0] !== 0 || l.location[1] !== 0)
        ? l.location
        : [];
    const year = number(vehicle.year);
    const price = number(retail.price);
    const miles = number(retail.miles);
    const make = text(vehicle.make);
    const model = text(vehicle.model);
    const vin = text(l.vin) ?? text(vehicle.vin);
    if (!vin || !year || !price || miles === undefined || !make || !model)
      continue;
    cars.push({
      id: vin,
      vin,
      year,
      make,
      model,
      trim: text(vehicle.trim),
      bodyType: text(vehicle.type) ?? text(vehicle.style),
      price,
      miles,
      dealerName: text(retail.dealer),
      city: text(retail.city),
      state: text(retail.state),
      zip: text(retail.zip),
      latitude: number(spot[1]),
      longitude: number(spot[0]),
      listingUrl: httpsUrl(retail.vdp),
      photo: httpsUrl(retail.primaryImage),
      drivetrain: text(vehicle.drivetrain),
      seats: number(vehicle.seats),
    });
  }
  return { total: number(b.total) ?? cars.length, cars };
}

/**
 * Asks auto.dev and returns the listings, or a plain error the page can show. People often
 * type a trim as the model ("BMW 430i", where auto.dev says "4 Series"), so when nothing
 * matches the model, it tries the trim.
 */
export async function findCars(
  query: FindCarsQuery,
  apiKey: string,
  fetchFn: typeof fetch = fetch,
): Promise<FindCarsResult | { error: string; status: number }> {
  const byModel = await askAutodev(autodevUrl(query, "model"), apiKey, fetchFn);
  if ("error" in byModel || byModel.total > 0) return byModel;
  const byTrim = await askAutodev(autodevUrl(query, "trim"), apiKey, fetchFn);
  if ("error" in byTrim) return byTrim;
  // auto.dev ignores a trim that matches nothing and sends every car of the make, so keep only
  // the cars whose trim really starts with what was typed, and none if no car's does.
  const cars = byTrim.cars.filter((car) =>
    startsWithName(car.trim, query.model),
  );
  return cars.length === 0 ? { total: 0, cars } : { total: byTrim.total, cars };
}

/** True when a model or trim name starts with the typed name ("430i xDrive" with "430i"). */
function startsWithName(name: string | undefined, typed: string): boolean {
  return (name ?? "").toLowerCase().startsWith(typed.trim().toLowerCase());
}

async function askAutodev(
  url: string,
  apiKey: string,
  fetchFn: typeof fetch,
): Promise<FindCarsResult | { error: string; status: number }> {
  const body = await autodevJson(url, apiKey, fetchFn);
  return isFailure(body) ? body : parseListings(body);
}

/** A failed request, as opposed to auto.dev's answer. */
function isFailure(value: unknown): value is { error: string; status: number } {
  return (
    typeof value === "object" &&
    value !== null &&
    "error" in value &&
    "status" in value &&
    typeof (value as { status: unknown }).status === "number" &&
    !("data" in value)
  );
}

/** Calls auto.dev with the key in a header, and returns its JSON or a plain error. */
async function autodevJson(
  url: string,
  apiKey: string,
  fetchFn: typeof fetch,
): Promise<unknown> {
  let response: Response;
  try {
    response = await fetchFn(url, {
      headers: { Authorization: `Bearer ${apiKey}` },
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });
  } catch {
    return { error: "Couldn't reach auto.dev. Try again.", status: 502 };
  }
  if (response.status === 401 || response.status === 403)
    return {
      error:
        "auto.dev didn't accept the API key. Check AUTODEV_API_KEY in .env.",
      status: 502,
    };
  if (response.status === 429)
    return {
      error: "auto.dev's limit for searches was reached. Try again later.",
      status: 429,
    };
  if (!response.ok)
    return {
      error: `auto.dev answered ${response.status}. Try again.`,
      status: 502,
    };
  try {
    return (await response.json()) as unknown;
  } catch {
    return {
      error: "auto.dev sent something unexpected. Try again.",
      status: 502,
    };
  }
}

function record(value: unknown): Record<string, unknown> {
  return typeof value === "object" && value !== null
    ? (value as Record<string, unknown>)
    : {};
}

function text(value: unknown): string | undefined {
  return typeof value === "string" && value.trim() !== ""
    ? value.trim()
    : typeof value === "number"
      ? String(value)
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

/** A car to find a photo of: make and model, and the year when known. */
export interface PhotoQuery {
  make: string;
  model: string;
  year?: number;
}

/** Checks a photo request, or says what's wrong with it. */
export function parsePhotoQuery(
  params: URLSearchParams,
): PhotoQuery | { error: string } {
  const make = (params.get("make") ?? "").trim();
  const model = (params.get("model") ?? "").trim();
  const yearText = params.get("year");
  const year =
    yearText === null || yearText === "" ? undefined : Number(yearText);
  if (!/^[\p{L}\p{N} .&'-]{1,40}$/u.test(make))
    return { error: "Pick a make." };
  if (!/^[\p{L}\p{N} .&'/+-]{1,40}$/u.test(model))
    return { error: "Pick a model." };
  if (
    year !== undefined &&
    !(Number.isInteger(year) && year >= 1900 && year <= 2100)
  )
    return { error: "That year doesn't look right." };
  return { make, model, year };
}

/**
 * The searches tried for a photo, closest first: the model as named ("330i"), a model that
 * starts with it ("296" → "296 GTB"), then a trim that starts with it ("330i" in the "3 Series");
 * each for the car's year, then any year. Only make and model are needed: no ZIP, price or miles.
 */
export function photoUrls(query: PhotoQuery): string[] {
  const matches: [string, string][] = [
    ["vehicle.model", query.model],
    ["vehicle.model", `${query.model}*`],
    ["vehicle.trim", `${query.model}*`],
  ];
  const years =
    query.year === undefined ? [undefined] : [query.year, undefined];
  return years.flatMap((year) =>
    matches.map(([field, value]) => {
      const params = new URLSearchParams({
        "vehicle.make": query.make,
        [field]: value,
        ...(year === undefined ? {} : { "vehicle.year": String(year) }),
        limit: "5",
      });
      return `${AUTODEV_LISTINGS}?${params}`;
    }),
  );
}

/** The first photo in auto.dev's answer of a car with this model or trim, always https. */
export function firstPhoto(body: unknown, model: string): string | undefined {
  const data = record(body).data;
  if (!Array.isArray(data)) return undefined;
  for (const raw of data) {
    const vehicle = record(record(raw).vehicle);
    // auto.dev ignores a trim that matches nothing, so check the car is the one asked for.
    if (
      !startsWithName(text(vehicle.model), model) &&
      !startsWithName(text(vehicle.trim), model)
    )
      continue;
    const photo = httpsUrl(record(record(raw).retailListing).primaryImage);
    if (photo) return photo;
  }
  return undefined;
}

/** A photo of this kind of car from a real listing, trying the closest match first. */
export async function findCarPhoto(
  query: PhotoQuery,
  apiKey: string,
  fetchFn: typeof fetch = fetch,
): Promise<{ photo: string | null } | { error: string; status: number }> {
  for (const url of photoUrls(query)) {
    const body = await autodevJson(url, apiKey, fetchFn);
    if (isFailure(body)) return body;
    const photo = firstPhoto(body, query.model);
    if (photo) return { photo };
  }
  return { photo: null };
}

/** A saved car to score against similar listings near it. */
export interface MarketQuery {
  make: string;
  model: string;
  year: number;
  miles: number;
  price: number;
  /** Where the car is, to look nearby; anywhere in the US when unknown. */
  zip?: string;
  /** CarPick's body type, to match the body style for the price score. */
  body?: string;
}

/** Checks a score request, or says what's wrong with it. */
export function parseMarketQuery(
  params: URLSearchParams,
): MarketQuery | { error: string } {
  const car = parsePhotoQuery(params);
  if ("error" in car) return car;
  if (car.year === undefined) return { error: "That year doesn't look right." };
  const miles = Number(params.get("miles"));
  const price = Number(params.get("price"));
  const zip = params.get("zip") ?? "";
  const body = params.get("body") ?? "";
  if (!Number.isInteger(miles) || miles < 0 || miles > 2_000_000)
    return { error: "That mileage doesn't look right." };
  if (!Number.isFinite(price) || price <= 0 || price > 10_000_000)
    return { error: "That price doesn't look right." };
  if (zip !== "" && !/^\d{5}$/.test(zip))
    return { error: "Enter a 5-digit ZIP code." };
  if (body !== "" && !(body in BODY_STYLES))
    return { error: "That body type doesn't look right." };
  return {
    make: car.make,
    model: car.model,
    year: car.year,
    miles,
    price: Math.round(price),
    zip: zip || undefined,
    body: body || undefined,
  };
}

/** auto.dev's body style for each CarPick type (its names end this way, like "4dr SUV"). */
const BODY_STYLES: Record<string, string> = {
  sedan: "*Sedan",
  coupe: "*Coupe",
  convertible: "*Convertible",
  hatchback: "*Hatchback",
  wagon: "*Wagon",
  suv: "*SUV",
  pickup: "*Pickup",
  minivan: "*Van",
};

/** How far a similar car's miles may be from this one's, for the price score. */
const SIMILAR_MILES = 25_000;
/** Fewest similar listings a score is based on. */
export const ENOUGH_LISTINGS = 5;
/** How far to look: nearby first, then wider when that finds too few. */
export const SEARCH_RADII = [100, 300] as const;
/** Asking prices below this are down payments or mistakes, not prices. */
const LOWEST_REAL_PRICE = 1000;
const HIGHEST = 100_000_000;

/** One score: 1–10 and the listings it's based on, or how many it found when too few. */
/** One of the real listings a score was based on, to show and link to. */
export interface ScoreExample {
  year: number;
  trim?: string;
  price: number;
  miles: number;
  dealer?: string;
  city?: string;
  state?: string;
  /** The dealer's page for it, always https. */
  url: string;
}

/** What counted as similar, so the user can see what their car was compared with. */
export interface SimilarTo {
  /** Model years, both included. */
  years: [number, number];
  /** Miles, both included, when the score only counted cars with similar miles. */
  miles?: [number, number];
  /** CarPick's body type, when only that body style counted. */
  body?: string;
}

/** Lowest, middle and highest value among the listings CarPick looked at closely. */
export interface SeenRange {
  low: number;
  middle: number;
  high: number;
  /** How many listings those come from (auto.dev sends up to 20 at a time). */
  from: number;
}

/**
 * One score: 1–10 and the listings it's based on, or how many it found when too few. With it:
 * how many of those this car beats (asking more, or with more miles), what counted as similar,
 * the range seen, and a few of the actual listings.
 */
export interface MarketScore {
  score: number | null;
  listings: number;
  radius: number | null;
  beaten?: number;
  similar?: SimilarTo;
  seen?: SeenRange;
  examples?: ScoreExample[];
}

export interface MarketScores {
  price: MarketScore;
  mileage: MarketScore;
}

/** 1–10 from the share of similar listings this car beats (a tie counts as half). */
export function scoreFromShare(beaten: number, ties: number, total: number) {
  const share = Math.min(1, Math.max(0, (beaten + ties / 2) / total));
  return 1 + Math.round(9 * share);
}

/**
 * Scores a car against real listings near it: price against the same model and body style a
 * year either side with similar miles, and mileage against the same model a year either side
 * (10 = fewer miles than almost all of them, 1 = more). Each looks within 100 miles, then 300.
 */
export async function findMarketScores(
  query: MarketQuery,
  apiKey: string,
  fetchFn: typeof fetch = fetch,
): Promise<MarketScores | { error: string; status: number }> {
  const name = await modelFilter(query, apiKey, fetchFn);
  if (isFailure(name)) return name;
  const none: MarketScore = { score: null, listings: 0, radius: null };
  const nameIsTrim = name !== null && "vehicle.trim" in name;
  if (name === null) return { price: none, mileage: none };
  const nameKey = nameIsTrim ? "trim" : "model";

  /**
   * How many listings match. auto.dev drops the model or trim filter when nothing matches
   * the rest, and counts other models instead, so the listings it sends back are checked:
   * if any is another model, only the ones that really match are counted.
   */
  const count = async (
    filters: Record<string, string>,
  ): Promise<
    { total: number; matches: unknown[] } | { error: string; status: number }
  > => {
    const params = new URLSearchParams({
      "retailListing.used": "true",
      limit: "20",
      includes: "total",
      ...filters,
    });
    const body = await autodevJson(
      `${AUTODEV_LISTINGS}?${params}`,
      apiKey,
      fetchFn,
    );
    if (isFailure(body)) return body;
    const data = record(body).data;
    const sample = Array.isArray(data) ? data : [];
    const matches = sample.filter((raw) =>
      startsWithName(text(record(record(raw).vehicle)[nameKey]), query.model),
    );
    return {
      total:
        matches.length === sample.length
          ? (number(record(body).total) ?? sample.length)
          : matches.length,
      matches,
    };
  };

  const years = `${query.year - 1}-${query.year + 1}`;
  const nearMiles = `${Math.max(0, query.miles - SIMILAR_MILES)}-${query.miles + SIMILAR_MILES}`;
  const base = { "vehicle.make": query.make, ...name };

  /**
   * Counts the similar listings and the ones this car beats, nearby first and wider when
   * too few. `beats` gives the filters for listings it beats, and for ties if any.
   */
  const score = async (
    similar: Record<string, string>,
    similarTo: SimilarTo,
    beats: Record<string, string>,
    by: "price" | "miles",
  ): Promise<MarketScore | { error: string; status: number }> => {
    const radii: (number | null)[] = query.zip ? [...SEARCH_RADII] : [null];
    let found = 0;
    let radius: number | null = null;
    const mine = by === "price" ? query.price : query.miles;
    for (radius of radii) {
      const area: Record<string, string> =
        radius === null ? {} : { zip: query.zip!, distance: String(radius) };
      const all = await count({ ...base, ...similar, ...area });
      if ("error" in all) return all;
      found = all.total;
      if (all.total < ENOUGH_LISTINGS) continue;
      const beaten = await count({ ...base, ...similar, ...area, ...beats });
      if ("error" in beaten) return beaten;
      const examples = scoreExamples(all.matches, by, mine);
      return {
        score: scoreFromShare(beaten.total, 0, all.total),
        listings: all.total,
        radius,
        beaten: beaten.total,
        similar: similarTo,
        seen: seenRange(all.matches, by),
        examples,
      };
    }
    return { score: null, listings: found, radius, similar: similarTo };
  };

  const style = query.body ? BODY_STYLES[query.body] : undefined;
  const yearRange: [number, number] = [query.year - 1, query.year + 1];
  const price = await score(
    {
      "vehicle.year": years,
      "retailListing.miles": nearMiles,
      "retailListing.price": `${LOWEST_REAL_PRICE}-${HIGHEST}`,
      ...(style ? { "vehicle.style": style } : {}),
    },
    {
      years: yearRange,
      miles: [
        Math.max(0, query.miles - SIMILAR_MILES),
        query.miles + SIMILAR_MILES,
      ],
      ...(style ? { body: query.body } : {}),
    },
    // Listings asking more than this car.
    { "retailListing.price": `${query.price + 1}-${HIGHEST}` },
    "price",
  );
  if ("error" in price) return price;
  const mileage = await score(
    { "vehicle.year": years },
    { years: yearRange },
    // Listings with more miles than this car.
    { "retailListing.miles": `${query.miles + 1}-${HIGHEST}` },
    "miles",
  );
  if ("error" in mileage) return mileage;
  return { price, mileage };
}

/** How many real listings to show with a score. */
const EXAMPLES_SHOWN = 4;

/**
 * A few of the listings a score was based on, with a dealer link: the ones closest to this
 * car's price (or miles), so they're the most like it, from different dealers where it can.
 */
export function scoreExamples(
  matches: readonly unknown[],
  by: "price" | "miles",
  mine: number,
): ScoreExample[] {
  const examples: ScoreExample[] = [];
  for (const raw of matches) {
    const vehicle = record(record(raw).vehicle);
    const retail = record(record(raw).retailListing);
    const year = number(vehicle.year);
    const price = number(retail.price);
    const miles = number(retail.miles);
    const url = httpsUrl(retail.vdp);
    // A "$500" price is a down payment, not what the car costs.
    if (!year || !price || price < LOWEST_REAL_PRICE) continue;
    if (miles === undefined || !url) continue;
    examples.push({
      year,
      trim: text(vehicle.trim),
      price,
      miles,
      dealer: text(retail.dealer),
      city: text(retail.city),
      state: text(retail.state),
      url,
    });
  }
  const value = (example: ScoreExample) =>
    by === "price" ? example.price : example.miles;
  const closest = examples.sort(
    (a, b) => Math.abs(value(a) - mine) - Math.abs(value(b) - mine),
  );
  // One per dealer first, so the links aren't all the same lot; then the next closest.
  const dealers = new Set<string>();
  const picked: ScoreExample[] = [];
  for (const example of closest) {
    const dealer = example.dealer ?? example.url;
    if (dealers.has(dealer)) continue;
    dealers.add(dealer);
    picked.push(example);
  }
  for (const example of closest)
    if (!picked.includes(example)) picked.push(example);
  return picked.slice(0, EXAMPLES_SHOWN);
}

/** The lowest, middle and highest price (or miles) among the listings looked at closely. */
export function seenRange(
  matches: readonly unknown[],
  by: "price" | "miles",
): SeenRange | undefined {
  const values = matches
    .map((raw) => number(record(record(raw).retailListing)[by]))
    .filter(
      (value): value is number =>
        value !== undefined && (by === "miles" || value >= LOWEST_REAL_PRICE),
    )
    .sort((a, b) => a - b);
  if (values.length === 0) return undefined;
  return {
    low: values[0],
    middle: values[Math.floor(values.length / 2)],
    high: values[values.length - 1],
    from: values.length,
  };
}

/**
 * How to ask auto.dev for this model: as the start of the model name ("Camry"), or of a trim
 * ("430i" is mostly a trim of BMW's 4 Series), whichever finds more listings. A few listings
 * are checked, since auto.dev ignores a trim that matches nothing. Null when neither finds it.
 */
async function modelFilter(
  query: MarketQuery,
  apiKey: string,
  fetchFn: typeof fetch,
): Promise<Record<string, string> | null | { error: string; status: number }> {
  let best: { filter: Record<string, string>; total: number } | null = null;
  for (const [field, key] of [
    ["vehicle.model", "model"],
    ["vehicle.trim", "trim"],
  ] as const) {
    const filter = { [field]: `${query.model}*` };
    const params = new URLSearchParams({
      "vehicle.make": query.make,
      ...filter,
      "retailListing.used": "true",
      limit: "5",
      includes: "total",
    });
    const body = await autodevJson(
      `${AUTODEV_LISTINGS}?${params}`,
      apiKey,
      fetchFn,
    );
    if (isFailure(body)) return body;
    const data = record(body).data;
    const matches =
      Array.isArray(data) &&
      data.length > 0 &&
      data.every((raw) =>
        startsWithName(text(record(record(raw).vehicle)[key]), query.model),
      );
    const total =
      number(record(body).total) ?? (Array.isArray(data) ? data.length : 0);
    if (matches && (best === null || total > best.total))
      best = { filter, total };
  }
  return best?.filter ?? null;
}

/** What a car's own dealer listing says: drivetrain, seats, and its asking price today. */
export interface ListingFacts {
  drivetrain?: string;
  seats?: number;
  /** The asking price now, when the listing is still up and shows a real price. */
  price?: number;
  /** False when the dealer took the listing down (sold, or no longer for sale). */
  listed?: boolean;
}

/** A VIN as CarPick saves it: 17 letters and numbers, never I, O or Q. */
export function isVin(text: string): boolean {
  return /^[A-HJ-NPR-Z0-9]{17}$/.test(text);
}

/**
 * Reads one car's dealer listing by its VIN for what it says about the drivetrain and seats.
 * auto.dev's free plan has no feature lists (those need its paid build data), so these two
 * are what a listing can confirm. Empty when the listing is gone.
 */
export async function findListingFacts(
  vin: string,
  apiKey: string,
  fetchFn: typeof fetch = fetch,
): Promise<ListingFacts | { error: string; status: number }> {
  let response: Response;
  try {
    response = await fetchFn(`${AUTODEV_LISTINGS}/${encodeURIComponent(vin)}`, {
      headers: { Authorization: `Bearer ${apiKey}` },
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });
  } catch {
    return { error: "Couldn't reach auto.dev. Try again.", status: 502 };
  }
  if (response.status === 404) return { listed: false };
  if (!response.ok)
    return { error: `auto.dev answered ${response.status}.`, status: 502 };
  try {
    const data = record(record(await response.json()).data);
    const vehicle = record(data.vehicle);
    // auto.dev keeps the last copy of a listing that's gone, marked with when it went.
    const listed = !data.removedAt;
    const price = number(record(data.retailListing).price);
    return {
      drivetrain: text(vehicle.drivetrain),
      seats: number(vehicle.seats),
      listed,
      price:
        listed && price !== undefined && price >= LOWEST_REAL_PRICE
          ? price
          : undefined,
    };
  } catch {
    return { error: "auto.dev sent something unexpected.", status: 502 };
  }
}

/** One similar listing on a car's price vs miles chart. */
export interface ChartPoint {
  year: number;
  trim?: string;
  price: number;
  miles: number;
  dealer?: string;
  city?: string;
  state?: string;
  /** The dealer's page for it, always https, when the listing has one. */
  url?: string;
}

/** The listings for a price vs miles chart, and where and which years they came from. */
export interface PriceMiles {
  points: ChartPoint[];
  /** Miles around the car's ZIP that were searched, or null for anywhere. */
  radius: number | null;
  years: [number, number];
}

/** Pages of 20 listings a chart asks for (each page is one auto.dev call). */
const CHART_PAGES = 2;

/**
 * The listings to draw: only this model (auto.dev sometimes sends others), with a real price
 * and miles, each car once, and never the saved car itself.
 */
export function chartPoints(
  data: readonly unknown[],
  model: string,
  nameKey: "model" | "trim",
  skipVin?: string,
): ChartPoint[] {
  const points: ChartPoint[] = [];
  const seen = new Set<string>();
  for (const raw of data) {
    const vehicle = record(record(raw).vehicle);
    const retail = record(record(raw).retailListing);
    const vin = text(record(raw).vin) ?? text(vehicle.vin);
    const year = number(vehicle.year);
    const price = number(retail.price);
    const miles = number(retail.miles);
    if (!startsWithName(text(vehicle[nameKey]), model)) continue;
    if (!year || !price || price < LOWEST_REAL_PRICE || price > HIGHEST)
      continue;
    if (miles === undefined || miles < 0) continue;
    if (vin && (vin === skipVin || seen.has(vin))) continue;
    if (vin) seen.add(vin);
    points.push({
      year,
      trim: text(vehicle.trim),
      price,
      miles,
      dealer: text(retail.dealer),
      city: text(retail.city),
      state: text(retail.state),
      url: httpsUrl(retail.vdp),
    });
  }
  return points;
}

/**
 * Similar listings for a car's price vs miles chart: the same model a year either side, near
 * the car's ZIP (within 100 miles, then 300 when that finds too few), up to 40 of them.
 */
export async function findPriceMiles(
  query: MarketQuery,
  apiKey: string,
  fetchFn: typeof fetch = fetch,
  skipVin?: string,
): Promise<PriceMiles | { error: string; status: number }> {
  const years: [number, number] = [query.year - 1, query.year + 1];
  const name = await modelFilter(query, apiKey, fetchFn);
  if (isFailure(name)) return name;
  if (name === null) return { points: [], radius: null, years };
  const nameKey = "vehicle.trim" in name ? "trim" : "model";
  const radii: (number | null)[] = query.zip ? [...SEARCH_RADII] : [null];
  let points: ChartPoint[] = [];
  let radius: number | null = null;
  for (radius of radii) {
    const raw: unknown[] = [];
    for (let page = 1; page <= CHART_PAGES; page++) {
      const params = new URLSearchParams({
        "vehicle.make": query.make,
        ...name,
        "vehicle.year": `${years[0]}-${years[1]}`,
        "retailListing.used": "true",
        limit: String(PAGE_SIZE),
        page: String(page),
        ...(radius === null
          ? {}
          : { zip: query.zip!, distance: String(radius) }),
      });
      const body = await autodevJson(
        `${AUTODEV_LISTINGS}?${params}`,
        apiKey,
        fetchFn,
      );
      if (isFailure(body)) return body;
      const data = record(body).data;
      const batch = Array.isArray(data) ? data : [];
      raw.push(...batch);
      if (batch.length < PAGE_SIZE) break;
    }
    points = chartPoints(raw, query.model, nameKey, skipVin);
    if (points.length >= ENOUGH_LISTINGS) break;
  }
  return { points, radius, years };
}

/**
 * Visor (api.visor.vin) as the dealer-data source: the same five answers CarPick's auto.dev
 * backend gives (Find cars, a photo, market scores, listing facts and the price vs miles chart),
 * in the same shapes, so the page works unchanged. Every Visor search is billed from a prepaid
 * balance, so each answer uses as few requests as it can: one, or two when widening or retrying.
 * It runs on CarPick's server, never in the browser, so the API key stays out of the page.
 */
import {
  chartPoints,
  ENOUGH_LISTINGS,
  PAGE_SIZE,
  scoreExamples,
  scoreFromShare,
  SEARCH_RADII,
  seenRange,
  type FindCarsQuery,
  type FindCarsResult,
  type FoundCar,
  type ListingFacts,
  type MarketQuery,
  type MarketScore,
  type MarketScores,
  type PhotoQuery,
  type PriceMiles,
} from "./autodev.ts";

const VISOR_LISTINGS = "https://api.visor.vin/v1/listings";
const REQUEST_TIMEOUT_MS = 15_000;
/** Most listings one Visor search returns, all for the price of one request. */
export const VISOR_MAX_ROWS = 100;
/** Every pre-owned car: Visor's "used" leaves out certified ones. */
const PRE_OWNED = "used,certified";
/** Asking prices below this are down payments or mistakes, not prices. */
const LOWEST_REAL_PRICE = 1000;
/** How far a similar car's miles may be from this one's, for the price score. */
const SIMILAR_MILES = 25_000;

const FIND_FIELDS = [
  "year",
  "make",
  "model",
  "trim",
  "body_type",
  "drivetrain",
  "seating_capacity",
  "price",
  "miles",
  "dealer_name",
  "city",
  "state",
  "postal_code",
  "latitude",
  "longitude",
  "distance_miles",
  "vdp_url",
  "photo_urls",
].join(",");
/** What a score or chart needs from each similar listing. */
const MARKET_FIELDS = "year,trim,price,miles,dealer_name,city,state,vdp_url";

export type Failure = { error: string; status: number };

export function isFailure(value: unknown): value is Failure {
  return (
    typeof value === "object" &&
    value !== null &&
    "error" in value &&
    "status" in value &&
    !("data" in value)
  );
}

/** One page of Visor's answer: its listings, how many match in all, and whether the model matched. */
interface VisorPage {
  rows: Record<string, unknown>[];
  total: number;
  /** True when Visor said the model name matched no listing. */
  unmatchedModel: boolean;
}

/** Calls Visor with the key in a header, and returns its page of listings or a plain error. */
async function askVisor(
  params: URLSearchParams,
  apiKey: string,
  fetchFn: typeof fetch,
): Promise<VisorPage | Failure> {
  let response: Response;
  try {
    response = await fetchFn(`${VISOR_LISTINGS}?${params}`, {
      headers: { Authorization: `Bearer ${apiKey}` },
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });
  } catch {
    return { error: "Couldn't reach Visor. Try again.", status: 502 };
  }
  if (!response.ok) return visorError(response.status);
  try {
    const body = record(await response.json());
    const data = Array.isArray(body.data) ? body.data.map(record) : [];
    const warnings = record(body.meta).warnings;
    return {
      rows: data,
      total: number(record(body.pagination).total) ?? data.length,
      unmatchedModel:
        Array.isArray(warnings) &&
        warnings.some(
          (warning) =>
            record(warning).code === "unmatched_filter_value" &&
            record(warning).param === "model",
        ),
    };
  } catch {
    return {
      error: "Visor sent something unexpected. Try again.",
      status: 502,
    };
  }
}

/** What the page says for each Visor error (none of these are billed). */
export function visorError(status: number): Failure {
  if (status === 401 || status === 403)
    return {
      error: "Visor didn't accept the API key. Check VISOR_API_KEY.",
      status: 502,
    };
  if (status === 402)
    return {
      error:
        "CarPick's free Visor credit is used up, so live dealer listings are paused.",
      status: 402,
    };
  if (status === 429)
    return {
      error: "Too many dealer searches at once. Try again in a minute.",
      status: 429,
    };
  if (status === 503)
    return { error: "Visor is busy. Try again in a minute.", status: 503 };
  return { error: `Visor answered ${status}. Try again.`, status: 502 };
}

/**
 * Searches by make and model; when Visor says the model matched nothing (people often type a
 * trim, like BMW "430i"), it tries the same words as a trim, once.
 */
async function searchByName(
  name: { make: string; model: string },
  rest: Record<string, string>,
  apiKey: string,
  fetchFn: typeof fetch,
): Promise<VisorPage | Failure> {
  const byModel = await askVisor(
    new URLSearchParams({ make: name.make, model: name.model, ...rest }),
    apiKey,
    fetchFn,
  );
  if (isFailure(byModel) || byModel.total > 0 || !byModel.unmatchedModel)
    return byModel;
  return askVisor(
    new URLSearchParams({ make: name.make, trim: name.model, ...rest }),
    apiKey,
    fetchFn,
  );
}

/** Visor's search for one page of Find cars: used and certified cars near a ZIP, nearest first. */
export function findParams(query: FindCarsQuery): Record<string, string> {
  return {
    inventory_type: PRE_OWNED,
    postal_code: query.zip,
    radius: String(query.radius),
    min_price: String(LOWEST_REAL_PRICE),
    sort: "distance",
    limit: String(PAGE_SIZE),
    offset: String(query.start),
    fields: FIND_FIELDS,
  };
}

/** Keeps the listings that have a price, miles and a year, in the shape the page uses. */
export function visorCars(
  rows: readonly Record<string, unknown>[],
): FoundCar[] {
  const cars: FoundCar[] = [];
  for (const row of rows) {
    const vin = text(row.vin);
    const year = number(row.year);
    const price = number(row.price);
    const miles = number(row.miles);
    const make = text(row.make);
    const model = text(row.model);
    if (!vin || !year || !price || price < LOWEST_REAL_PRICE) continue;
    if (miles === undefined || !make || !model) continue;
    const photos = Array.isArray(row.photo_urls) ? row.photo_urls : [];
    cars.push({
      id: vin,
      vin,
      year,
      make,
      model,
      trim: text(row.trim),
      bodyType: text(row.body_type),
      price,
      miles,
      dealerName: text(row.dealer_name),
      city: text(row.city),
      state: text(row.state),
      zip: text(row.postal_code),
      latitude: number(row.latitude),
      longitude: number(row.longitude),
      distance: number(row.distance_miles),
      listingUrl: httpsUrl(row.vdp_url),
      photo: photos.map(httpsUrl).find(Boolean),
      drivetrain: text(row.drivetrain),
      seats: number(row.seating_capacity),
    });
  }
  return cars;
}

/** One page of Find cars from Visor: one request, or two when the model is really a trim. */
export async function findCarsOnVisor(
  query: FindCarsQuery,
  apiKey: string,
  fetchFn: typeof fetch = fetch,
): Promise<FindCarsResult | Failure> {
  const page = await searchByName(query, findParams(query), apiKey, fetchFn);
  if (isFailure(page)) return page;
  return { total: page.total, cars: visorCars(page.rows) };
}

/** A photo of this kind of car from a real listing: its year first, then any year. */
export async function findVisorPhoto(
  query: PhotoQuery,
  apiKey: string,
  fetchFn: typeof fetch = fetch,
): Promise<{ photo: string | null } | Failure> {
  const years =
    query.year === undefined ? [undefined] : [query.year, undefined];
  for (const year of years) {
    const page = await searchByName(
      query,
      {
        inventory_type: PRE_OWNED,
        ...(year === undefined ? {} : { year: String(year) }),
        limit: "5",
        fields: "photo_urls",
      },
      apiKey,
      fetchFn,
    );
    if (isFailure(page)) return page;
    for (const row of page.rows) {
      const photos = Array.isArray(row.photo_urls) ? row.photo_urls : [];
      const photo = photos.map(httpsUrl).find(Boolean);
      if (photo) return { photo };
    }
  }
  return { photo: null };
}

/**
 * A Visor listing in the shape CarPick's scoring and chart code reads (auto.dev's), so both
 * sources score and draw cars exactly the same way. Visor already matched the model, so the
 * model is the one asked for.
 */
export function asScoringRow(
  row: Record<string, unknown>,
  model: string,
): Record<string, unknown> {
  return {
    vin: text(row.vin),
    vehicle: { year: row.year, model, trim: row.trim },
    retailListing: {
      price: row.price,
      miles: row.miles,
      dealer: row.dealer_name,
      city: row.city,
      state: row.state,
      vdp: row.vdp_url,
    },
  };
}

/**
 * Up to 100 used listings of this model a year either side, nearest first: within `radius`
 * miles of the ZIP, or anywhere in the US without one. One request (two if the model is a trim).
 */
async function similarListings(
  query: MarketQuery,
  radius: number | null,
  apiKey: string,
  fetchFn: typeof fetch,
): Promise<Record<string, unknown>[] | Failure> {
  const page = await searchByName(
    query,
    {
      inventory_type: PRE_OWNED,
      year: [query.year - 1, query.year, query.year + 1].join(","),
      ...(radius === null
        ? {}
        : {
            postal_code: query.zip!,
            radius: String(radius),
            sort: "distance",
          }),
      limit: String(VISOR_MAX_ROWS),
      fields: MARKET_FIELDS,
    },
    apiKey,
    fetchFn,
  );
  if (isFailure(page)) return page;
  return page.rows.map((row) => asScoringRow(row, query.model));
}

/** The miles around the ZIP to look within, nearest first; anywhere without a ZIP. */
function radiiFor(query: MarketQuery): (number | null)[] {
  return query.zip ? [...SEARCH_RADII] : [null];
}

/**
 * Scores the car against the listings found: price against those with similar miles (and a
 * real price), mileage against all of them. Null when too few to score.
 */
export function scoreAgainst(
  query: MarketQuery,
  rows: readonly Record<string, unknown>[],
  radius: number | null,
  by: "price" | "miles",
): MarketScore {
  const years: [number, number] = [query.year - 1, query.year + 1];
  const milesRange: [number, number] = [
    Math.max(0, query.miles - SIMILAR_MILES),
    query.miles + SIMILAR_MILES,
  ];
  const valueOf = (row: Record<string, unknown>) =>
    number(record(row.retailListing)[by]);
  const similar = rows.filter((row) => {
    const value = valueOf(row);
    if (value === undefined) return false;
    if (by === "miles") return value >= 0;
    const miles = number(record(row.retailListing).miles);
    return (
      value >= LOWEST_REAL_PRICE &&
      miles !== undefined &&
      miles >= milesRange[0] &&
      miles <= milesRange[1]
    );
  });
  const similarTo = by === "price" ? { years, miles: milesRange } : { years };
  if (similar.length < ENOUGH_LISTINGS)
    return {
      score: null,
      listings: similar.length,
      radius,
      similar: similarTo,
    };
  const mine = by === "price" ? query.price : query.miles;
  const beaten = similar.filter((row) => valueOf(row)! > mine).length;
  const ties = similar.filter((row) => valueOf(row) === mine).length;
  return {
    score: scoreFromShare(beaten, ties, similar.length),
    listings: similar.length,
    radius,
    beaten,
    similar: similarTo,
    seen: seenRange(similar, by),
    examples: scoreExamples(similar, by, mine),
  };
}

/**
 * Scores a car against the (up to 100) nearest similar listings: one Visor request within 100
 * miles, and one more within 300 only when either score found too few.
 */
export async function findVisorMarketScores(
  query: MarketQuery,
  apiKey: string,
  fetchFn: typeof fetch = fetch,
): Promise<MarketScores | Failure> {
  let price: MarketScore | undefined;
  let mileage: MarketScore | undefined;
  const radii = radiiFor(query);
  for (const [i, radius] of radii.entries()) {
    const rows = await similarListings(query, radius, apiKey, fetchFn);
    if (isFailure(rows)) return rows;
    const last = i === radii.length - 1;
    if (price?.score == null) {
      const next = scoreAgainst(query, rows, radius, "price");
      if (next.score !== null || last) price = next;
    }
    if (mileage?.score == null) {
      const next = scoreAgainst(query, rows, radius, "miles");
      if (next.score !== null || last) mileage = next;
    }
    if (price?.score != null && mileage?.score != null) break;
  }
  return { price: price!, mileage: mileage! };
}

/**
 * Similar listings for a car's price vs miles chart: the same model a year either side, near
 * the car's ZIP (100 miles, then 300 when that finds too few), up to 100 of them.
 */
export async function findVisorPriceMiles(
  query: MarketQuery,
  apiKey: string,
  fetchFn: typeof fetch = fetch,
  skipVin?: string,
): Promise<PriceMiles | Failure> {
  const years: [number, number] = [query.year - 1, query.year + 1];
  let result: PriceMiles = { points: [], radius: null, years };
  for (const radius of radiiFor(query)) {
    const rows = await similarListings(query, radius, apiKey, fetchFn);
    if (isFailure(rows)) return rows;
    result = {
      points: chartPoints(rows, query.model, "model", skipVin),
      radius,
      years,
    };
    if (result.points.length >= ENOUGH_LISTINGS) break;
  }
  return result;
}

/** What a car's own dealer listing says, by its VIN: one request. Not listed when it's gone. */
export async function findVisorListingFacts(
  vin: string,
  apiKey: string,
  fetchFn: typeof fetch = fetch,
): Promise<ListingFacts | Failure> {
  const page = await askVisor(
    new URLSearchParams({
      vin,
      limit: "1",
      fields: "drivetrain,seating_capacity,price",
    }),
    apiKey,
    fetchFn,
  );
  if (isFailure(page)) return page;
  const row = page.rows[0];
  if (!row) return { listed: false };
  const price = number(row.price);
  return {
    drivetrain: text(row.drivetrain),
    seats: number(row.seating_capacity),
    listed: true,
    price:
      price !== undefined && price >= LOWEST_REAL_PRICE ? price : undefined,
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
    : typeof value === "number"
      ? String(value)
      : undefined;
}

function number(value: unknown): number | undefined {
  const n = typeof value === "string" && value !== "" ? Number(value) : value;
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

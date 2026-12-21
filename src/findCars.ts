import type { FindCarsResult } from "../server/autodev";
import type { CardogCar } from "../server/cardog";
import type { BodyType } from "./bodyTypes";
import { DEALER_DATA_COMING_SOON } from "./dealerData";
import { featuresFromListing, fillAnswers } from "./mustHaves";
import {
  isMarketScores,
  Listing,
  type CarLocation,
  type MarketBasis,
  type MarketScores,
} from "./listing";
import { distanceMiles } from "./localDeals";

/** One dealer listing, from auto.dev or Cardog (which also says how long it has been listed). */
export type FoundCar = CardogCar;

/**
 * A page of listings. auto.dev counts every match; Cardog doesn't, so its `total` is a lower
 * bound and `more` says whether another page may follow.
 */
export type FoundCars = FindCarsResult & {
  cars: FoundCar[];
  more?: boolean;
  /** Cardog's free searches left this month. */
  creditsLeft?: number;
};

/** How far the user can pick on Find cars, in miles (the backend accepts the same). */
export const FIND_DISTANCES = [10, 25, 50, 100];

/** CarPick's type for auto.dev's body type, when it maps onto one of the 8. */
export function bodyTypeFor(
  bodyType: string | undefined,
): BodyType | undefined {
  const text = (bodyType ?? "").toLowerCase();
  if (text.includes("pickup") || text.includes("truck")) return "pickup";
  if (text.includes("minivan") || text.includes("van")) return "minivan";
  if (text.includes("suv") || text.includes("crossover")) return "suv";
  if (text.includes("convertible") || text.includes("cabriolet"))
    return "convertible";
  if (text.includes("coupe")) return "coupe";
  if (text.includes("hatchback")) return "hatchback";
  if (text.includes("wagon")) return "wagon";
  if (text.includes("sedan")) return "sedan";
  return undefined;
}

/**
 * The model name to look for in Add a car's Model list. BMW-style listings say "4 Series" with
 * the trim "430i xDrive", and the list has "430i", so the trim's first word is the better match.
 */
export function pickerModel(car: FoundCar): string {
  return /^\d\s*series$/i.test(car.model) && car.trim
    ? car.trim.split(" ")[0]
    : car.model;
}

/** "2019 Toyota Camry SE". */
export function foundTitle(car: FoundCar): string {
  // Some listings repeat the trim in the model ("430i xDrive" twice), so it's shown once.
  const trim =
    car.trim && car.model.toLowerCase().endsWith(car.trim.toLowerCase())
      ? undefined
      : car.trim;
  return [car.year, car.make, car.model, trim].filter(Boolean).join(" ");
}

/** "Example Toyota · Lafayette, IN · 3 mi away", and "listed 5 days ago" when Cardog says. */
export function dealerLine(car: FoundCar): string {
  const place = [car.city, car.state].filter(Boolean).join(", ");
  const away =
    car.distance === undefined
      ? ""
      : `${car.distance < 1 ? "under 1" : Math.round(car.distance)} mi away`;
  const listed =
    car.daysListed === undefined
      ? ""
      : car.daysListed === 0
        ? "listed today"
        : `listed ${car.daysListed} day${car.daysListed === 1 ? "" : "s"} ago`;
  return [car.dealerName ?? "Dealer not listed", place, away, listed]
    .filter(Boolean)
    .join(" · ");
}

/** True when this listing is already on the shortlist, matched by VIN or by its link. */
export function isSaved(car: FoundCar, listings: readonly Listing[]): boolean {
  return listings.some(
    (listing) =>
      (car.vin !== undefined && listing.found?.vin === car.vin) ||
      (car.listingUrl !== undefined &&
        listing.found?.listingUrl === car.listingUrl),
  );
}

/**
 * The car saved from Add a car, with the dealer listing it was filled from: its photo, dealer,
 * trim, VIN and link, so it can be told apart and isn't saved twice. Left as typed when the
 * form was changed to a different car (another year or make) after filling it in.
 */
export function withFound(listing: Listing, car: FoundCar | null): Listing {
  if (
    car === null ||
    listing.year !== car.year ||
    listing.make.toLowerCase() !== car.make.toLowerCase()
  )
    return listing;
  return listing.with({
    photoUrl: listing.photoUrl ?? car.photo,
    found: {
      vin: car.vin,
      listingUrl: car.listingUrl,
      dealer: car.dealerName,
      trim: car.trim,
      drivetrain: car.drivetrain,
      seats: car.seats,
      factsChecked: true,
    },
    // AWD and a third row, when the listing itself shows them.
    ...fillAnswers(listing, featuresFromListing(car), "listing"),
  });
}

/** The dealer's spot on the map, when auto.dev gave one. */
export function dealerLocation(car: FoundCar): CarLocation | undefined {
  return car.zip && car.latitude !== undefined && car.longitude !== undefined
    ? { label: car.zip, lat: car.latitude, lon: car.longitude }
    : undefined;
}

/**
 * The cars nearest first, each with its miles from the searched ZIP. auto.dev gives the dealer's
 * spot but not the distance, and can't sort by it. Cars without a spot go last.
 */
export function nearestFirst(
  cars: readonly FoundCar[],
  from: CarLocation | undefined,
): FoundCar[] {
  const measured = cars.map((car) => {
    const spot = dealerLocation(car);
    return from && spot ? { ...car, distance: distanceMiles(from, spot) } : car;
  });
  return measured.sort(
    (a, b) => (a.distance ?? Infinity) - (b.distance ?? Infinity),
  );
}

/**
 * Asks CarPick's server for listings. A copy of CarPick without its server (a static host)
 * answers with a page instead of JSON, and gets the "coming soon" message.
 */
export async function searchCars(
  params: {
    make: string;
    model: string;
    zip: string;
    radius: number;
    start: number;
    /** The ZIP's spot, which Cardog searches around (auto.dev takes the ZIP itself). */
    at?: { lat: number; lon: number };
  },
  fetchFn: typeof fetch = fetch,
): Promise<FoundCars | { error: string }> {
  const query = new URLSearchParams({
    make: params.make,
    model: params.model,
    zip: params.zip,
    radius: String(params.radius),
    start: String(params.start),
    ...(params.at
      ? { lat: params.at.lat.toFixed(4), lng: params.at.lon.toFixed(4) }
      : {}),
  });
  let response: Response;
  try {
    response = await fetchFn(`./api/find-cars?${query}`);
  } catch {
    return { error: "Couldn't reach CarPick's server. Is it still running?" };
  }
  const isJson = (response.headers.get("Content-Type") ?? "").includes(
    "application/json",
  );
  if (!isJson) return { error: DEALER_DATA_COMING_SOON };
  const body = (await response.json()) as FoundCars | { error: string };
  return response.ok || "error" in body
    ? body
    : { error: "Something went wrong. Try again." };
}

/**
 * A photo of this kind of car (make, model and year) from a real listing, through CarPick's
 * server. Undefined when there's none or the server can't be reached: the card just has no photo.
 */
export async function fetchCarPhoto(
  car: { make: string; model: string; year: number },
  fetchFn: typeof fetch = fetch,
): Promise<string | undefined> {
  const query = new URLSearchParams({
    make: car.make,
    model: car.model,
    year: String(car.year),
  });
  try {
    const response = await fetchFn(`./api/car-photo?${query}`);
    if (!response.ok) return undefined;
    const body = (await response.json()) as { photo?: unknown };
    return typeof body.photo === "string" && body.photo.startsWith("https://")
      ? body.photo
      : undefined;
  } catch {
    return undefined;
  }
}

/** What a car is scored on: its price, miles, year, ZIP and body type. */
export function marketBasis(car: Listing): MarketBasis {
  const zip = car.location?.label ?? "";
  return {
    price: car.price,
    mileage: car.mileage,
    year: car.year,
    zip: /^\d{5}$/.test(zip) ? zip : "",
    body: car.bodyType ?? "",
  };
}

/** True when the car changed since it was scored, so it needs scoring again. */
export function basisChanged(car: Listing, basis: MarketBasis): boolean {
  const now = marketBasis(car);
  return (Object.keys(now) as (keyof MarketBasis)[]).some(
    (key) => now[key] !== basis[key],
  );
}

/**
 * The car's price, mileage and year scores against real listings near it, through CarPick's
 * server. Undefined when the server can't be reached or answers with something else.
 */
export async function fetchMarketScores(
  car: Listing,
  fetchFn: typeof fetch = fetch,
): Promise<Omit<MarketScores, "date"> | undefined> {
  const basis = marketBasis(car);
  const query = new URLSearchParams({
    make: car.make,
    model: car.model,
    year: String(basis.year),
    miles: String(basis.mileage),
    price: String(basis.price),
    zip: basis.zip,
    body: basis.body,
  });
  try {
    const response = await fetchFn(`./api/market-scores?${query}`);
    if (!response.ok) return undefined;
    const body = (await response.json()) as unknown;
    const scores = { ...(body as object), basis, date: "2000-01-01" };
    return isMarketScores(scores) ? scores : undefined;
  } catch {
    return undefined;
  }
}

/**
 * What a saved car's own dealer listing says about its drivetrain and seats, through
 * CarPick's server. Undefined when the server can't be reached.
 */
export async function fetchListingFacts(
  vin: string,
  fetchFn: typeof fetch = fetch,
): Promise<
  | { drivetrain?: string; seats?: number; price?: number; listed?: boolean }
  | undefined
> {
  try {
    const response = await fetchFn(
      `./api/listing-facts?${new URLSearchParams({ vin })}`,
    );
    if (!response.ok) return undefined;
    const body = (await response.json()) as Record<string, unknown>;
    return {
      drivetrain:
        typeof body.drivetrain === "string" ? body.drivetrain : undefined,
      seats: typeof body.seats === "number" ? body.seats : undefined,
      price: typeof body.price === "number" ? body.price : undefined,
      listed: typeof body.listed === "boolean" ? body.listed : undefined,
    };
  } catch {
    return undefined;
  }
}

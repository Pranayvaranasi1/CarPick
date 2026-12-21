import { isBodyType, type BodyType } from "./bodyTypes";
import type { ChecklistItem } from "./checklist";
import type { CarSize } from "./garageFit";
import type { FeatureAnswers, FeatureSources } from "./mustHaves";
import type { Inspection } from "./inspection";
import type { Quote } from "./quote";
import type { Shop } from "./service";
import type { VinCheck } from "./vin";
import type { Delivery } from "./delivery";
import type { LoanPlan } from "./loan";
import type { Warranty } from "./warranty";
import type { TestDrive } from "./testDrive";

/** The raw text a user typed into the add-listing form. */
export interface ListingFormInput {
  make: string;
  model: string;
  year: string;
  price: string;
  mileage: string;
  /** Optional link to a photo of the car. */
  photoUrl?: string;
  /** How far below the price to alert, in dollars, from the dropdown; blank means no alert. */
  alertDrop?: string;
  /** The price typed in when the dropdown is set to Custom amount. */
  alertPrice?: string;
  /** The 5-digit ZIP code where the car is for sale. */
  location?: string;
  /** Optional body style, like "suv", chosen from a list. */
  bodyType?: string;
  /** Optional fueleconomy.gov version id from the Version list; blank means "Not sure". */
  specsId?: string;
}

/** An error message for each form field that failed validation. */
export type ListingErrors = Partial<Record<keyof ListingFormInput, string>>;

export type ParseResult =
  { ok: true; listing: Listing } | { ok: false; errors: ListingErrors };

export const OLDEST_YEAR = 1950;
export const MAX_PRICE = 1_000_000;
const MAX_MILEAGE = 1_000_000;
const MAX_NAME_LENGTH = 50;
const MAX_LINK_LENGTH = 2000;
export const MAX_LOCATION_LENGTH = 100;
/** The price drops, in dollars, that Add a car's "Alert me below" dropdown offers. */
export const ALERT_DROPS = [500, 1000, 2000, 3000, 5000];
/** The dropdown choice that opens a box for typing any alert price. */
export const CUSTOM_ALERT = "custom";

/** A price the car was listed at, and the day it was recorded (YYYY-MM-DD, local time). */
export interface PricePoint {
  price: number;
  /** Missing for cars saved before CarPick kept price history. */
  date?: string;
}

/** Where a car is for sale: what the user typed, and the spot it was found at on the map. */
export interface CarLocation {
  label: string;
  lat: number;
  lon: number;
}

/** The dealer listing a car came from, saved with it from Find cars. */
export interface FoundSource {
  vin?: string;
  /** The dealer's page for the car (https only). */
  listingUrl?: string;
  dealer?: string;
  trim?: string;
  /** What the dealer listing says about its drivetrain ("AWD", "FWD"…) and seats. */
  drivetrain?: string;
  seats?: number;
  /** True once the listing was read for those, so it isn't asked again. */
  factsChecked?: boolean;
}

/** One score against similar listings: 1–10, or null when too few were found. */
/** What the car's dealer listing asked when CarPick last checked, for its price alert. */
export interface PriceCheck {
  /** The asking price then, or null when CarPick couldn't get it (listing gone, no VIN). */
  price: number | null;
  /** When it was checked, as an ISO date and time. */
  checkedAt: string;
}

/** A well-formed saved price check, so edited storage can't break a card. */
export function isPriceCheck(value: unknown): value is PriceCheck {
  if (typeof value !== "object" || value === null) return false;
  const v = value as Record<string, unknown>;
  return (
    (v.price === null ||
      (typeof v.price === "number" && v.price > 0 && v.price < 10_000_000)) &&
    typeof v.checkedAt === "string" &&
    !Number.isNaN(Date.parse(v.checkedAt))
  );
}

/** One of the real listings a score was based on, with a link to the dealer's page. */
export interface ScoreExample {
  year: number;
  trim?: string;
  price: number;
  miles: number;
  dealer?: string;
  city?: string;
  state?: string;
  url: string;
}

export interface MarketScore {
  score: number | null;
  /** How many similar listings it's based on (or were found, when too few). */
  listings: number;
  /** How far away they were looked for, in miles; null for anywhere in the US. */
  radius: number | null;
  /** How many of those this car beats: asking more for price, more miles for mileage. */
  beaten?: number;
  /** What counted as similar: model years, miles and body style (both ends included). */
  similar?: {
    years: [number, number];
    miles?: [number, number];
    body?: string;
  };
  /** The lowest, middle and highest seen among the listings looked at closely. */
  seen?: { low: number; middle: number; high: number; from: number };
  /** A few of the actual listings, closest to this car. */
  examples?: readonly ScoreExample[];
}

/** What a car was scored as, so the scores are looked up again when it changes. */
export interface MarketBasis {
  price: number;
  mileage: number;
  year: number;
  zip: string;
  body: string;
}

/** A car's price and mileage scores against real listings near it. */
export interface MarketScores {
  price: MarketScore;
  mileage: MarketScore;
  basis: MarketBasis;
  /** When they were looked up, YYYY-MM-DD, so they're looked up again later. */
  date: string;
}

function isMarketScore(value: unknown): value is MarketScore {
  if (typeof value !== "object" || value === null) return false;
  const v = value as Record<string, unknown>;
  const count = (x: unknown) => typeof x === "number" && x >= 0;
  const pair = (x: unknown) =>
    Array.isArray(x) && x.length === 2 && x.every(count);
  const similar = v.similar as Record<string, unknown> | undefined;
  const seen = v.seen as Record<string, unknown> | undefined;
  return (
    (v.score === null ||
      (typeof v.score === "number" &&
        Number.isInteger(v.score) &&
        v.score >= 1 &&
        v.score <= 10)) &&
    count(v.listings) &&
    (v.radius === null || typeof v.radius === "number") &&
    (v.beaten === undefined || count(v.beaten)) &&
    (similar === undefined ||
      (typeof similar === "object" &&
        similar !== null &&
        pair(similar.years) &&
        (similar.miles === undefined || pair(similar.miles)) &&
        (similar.body === undefined || typeof similar.body === "string"))) &&
    (seen === undefined ||
      (typeof seen === "object" &&
        seen !== null &&
        count(seen.low) &&
        count(seen.middle) &&
        count(seen.high) &&
        count(seen.from))) &&
    (v.examples === undefined ||
      (Array.isArray(v.examples) &&
        v.examples.length <= 10 &&
        v.examples.every(isScoreExample)))
  );
}

function isScoreExample(value: unknown): value is ScoreExample {
  if (typeof value !== "object" || value === null) return false;
  const v = value as Record<string, unknown>;
  const optionalText = (x: unknown) =>
    x === undefined || (typeof x === "string" && x.length <= 200);
  return (
    typeof v.year === "number" &&
    typeof v.price === "number" &&
    typeof v.miles === "number" &&
    typeof v.url === "string" &&
    v.url.length <= 2000 &&
    v.url.startsWith("https://") &&
    optionalText(v.trim) &&
    optionalText(v.dealer) &&
    optionalText(v.city) &&
    optionalText(v.state)
  );
}

/** Well-formed saved scores, so edited storage can't break a card. */
export function isMarketScores(value: unknown): value is MarketScores {
  if (typeof value !== "object" || value === null) return false;
  const v = value as Record<string, unknown>;
  const basis = v.basis as Record<string, unknown> | null | undefined;
  return (
    isMarketScore(v.price) &&
    isMarketScore(v.mileage) &&
    typeof basis === "object" &&
    basis !== null &&
    typeof basis.price === "number" &&
    typeof basis.mileage === "number" &&
    typeof basis.year === "number" &&
    typeof basis.zip === "string" &&
    typeof basis.body === "string" &&
    typeof v.date === "string" &&
    /^\d{4}-\d{2}-\d{2}$/.test(v.date)
  );
}

/** A well-formed saved listing source, so edited storage can't break a card. */
export function isFoundSource(value: unknown): value is FoundSource {
  if (typeof value !== "object" || value === null) return false;
  const v = value as Record<string, unknown>;
  const shortText = (x: unknown) =>
    x === undefined || (typeof x === "string" && x.length <= 200);
  return (
    shortText(v.vin) &&
    shortText(v.dealer) &&
    shortText(v.trim) &&
    shortText(v.drivetrain) &&
    (v.seats === undefined ||
      (typeof v.seats === "number" && v.seats > 0 && v.seats <= 20)) &&
    (v.factsChecked === undefined || typeof v.factsChecked === "boolean") &&
    (v.listingUrl === undefined ||
      (typeof v.listingUrl === "string" &&
        v.listingUrl.length <= 2000 &&
        v.listingUrl.startsWith("https://")))
  );
}

/** A used car the user is considering buying. */
export class Listing {
  constructor(
    readonly id: string,
    readonly make: string,
    readonly model: string,
    readonly year: number,
    readonly price: number,
    readonly mileage: number,
    readonly photoUrl?: string,
    readonly targetPrice?: number,
    /** Every price the car has had, oldest first; the last entry is the current price. */
    readonly priceHistory: readonly PricePoint[] = [{ price }],
    readonly location?: CarLocation,
    readonly bodyType?: BodyType,
    /** The fueleconomy.gov version the user picked, for exact specs; undefined shows ranges. */
    readonly specsId?: number,
    /** The user's notes and decision after a test drive. */
    readonly testDrive?: TestDrive,
    /** What the user has checked in person; undefined until they change the starting list. */
    readonly checklist?: readonly ChecklistItem[],
    /** The dealer's quote the user typed in. */
    readonly quote?: Quote,
    /** Which of the user's must-have features this car has; missing ids are "not sure yet". */
    readonly features?: FeatureAnswers,
    /** The car's length and width from its spec sheet, for the garage check. */
    readonly size?: CarSize,
    /** What NHTSA's VIN decoder said about this exact car. */
    readonly vinCheck?: VinCheck,
    /** Shops the user saved for servicing this car. */
    readonly shops?: readonly Shop[],
    /** How the user would ship or pick up the car, and what that costs. */
    readonly delivery?: Delivery,
    /** The loan and resale numbers typed in the Costs tab. */
    readonly loanPlan?: LoanPlan,
    /** When the warranty ends, by date and mileage. */
    readonly warranty?: Warranty,
    /** The gas tank's size in gallons, typed in My drives. */
    readonly tankGallons?: number,
    /** An electric car's range in miles, typed in My drives to replace the EPA figure. */
    readonly rangeMiles?: number,
    /** Where the car was found, when it was saved from Find cars. */
    readonly found?: FoundSource,
    /** Its price and mileage scores against real listings near it. */
    readonly marketScores?: MarketScores,
    /** Where each "Has it" CarPick filled in came from (its listing or its VIN). */
    readonly featureSources?: FeatureSources,
    /** The dealer's asking price when CarPick last checked, for the price alert. */
    readonly priceCheck?: PriceCheck,
    /** What the mechanic found and the repair estimates. */
    readonly inspection?: Inspection,
  ) {}

  /** A copy with some details changed; passing undefined clears an optional one. */
  with(changes: {
    price?: number;
    photoUrl?: string | undefined;
    targetPrice?: number | undefined;
    priceHistory?: readonly PricePoint[];
    location?: CarLocation | undefined;
    bodyType?: BodyType | undefined;
    specsId?: number | undefined;
    testDrive?: TestDrive | undefined;
    checklist?: readonly ChecklistItem[] | undefined;
    quote?: Quote | undefined;
    features?: FeatureAnswers | undefined;
    size?: CarSize | undefined;
    vinCheck?: VinCheck | undefined;
    shops?: readonly Shop[] | undefined;
    delivery?: Delivery | undefined;
    loanPlan?: LoanPlan | undefined;
    warranty?: Warranty | undefined;
    tankGallons?: number | undefined;
    rangeMiles?: number | undefined;
    found?: FoundSource | undefined;
    marketScores?: MarketScores | undefined;
    featureSources?: FeatureSources | undefined;
    priceCheck?: PriceCheck | undefined;
    inspection?: Inspection | undefined;
  }): Listing {
    const next = { ...this, ...changes };
    return new Listing(
      next.id,
      next.make,
      next.model,
      next.year,
      next.price,
      next.mileage,
      next.photoUrl,
      next.targetPrice,
      next.priceHistory,
      next.location,
      next.bodyType,
      next.specsId,
      next.testDrive,
      next.checklist,
      next.quote,
      next.features,
      next.size,
      next.vinCheck,
      next.shops,
      next.delivery,
      next.loanPlan,
      next.warranty,
      next.tankGallons,
      next.rangeMiles,
      next.found,
      next.marketScores,
      next.featureSources,
      next.priceCheck,
      next.inspection,
    );
  }

  get title(): string {
    return `${this.year} ${this.make} ${this.model}`;
  }

  /** Validates form text and builds a Listing, or reports what is wrong with each field. */
  static fromForm(
    input: ListingFormInput,
    id: string = newListingId(),
    today: string = todayString(),
  ): ParseResult {
    const errors: ListingErrors = {};
    const newestYear = newestModelYear();

    const make = input.make.trim();
    const model = input.model.trim();
    if (make === "") errors.make = "Choose a make.";
    else if (make.length > MAX_NAME_LENGTH) errors.make = "Make is too long.";
    if (model === "") errors.model = "Choose a model.";
    else if (model.length > MAX_NAME_LENGTH)
      errors.model = "Model is too long.";

    const year = parseNumber(input.year);
    if (year === null || !Number.isInteger(year))
      errors.year = "Choose a year.";
    else if (year < OLDEST_YEAR || year > newestYear)
      errors.year = `Year must be between ${OLDEST_YEAR} and ${newestYear}.`;

    const price = parsePrice(input.price);
    if ("error" in price) errors.price = price.error;

    const mileage = parseNumber(input.mileage);
    if (mileage === null || !Number.isInteger(mileage))
      errors.mileage = "Enter the mileage as a whole number.";
    else if (mileage < 0 || mileage > MAX_MILEAGE)
      errors.mileage = "Mileage must be between 0 and 1,000,000.";

    const photo = parseListingLink(input.photoUrl ?? "");
    if ("error" in photo) errors.photoUrl = photo.error;
    const zip = zipCodeError(input.location ?? "");
    if (zip) errors.location = zip;
    const bodyType = input.bodyType ?? "";
    if (bodyType !== "" && !isBodyType(bodyType))
      errors.bodyType = "Choose a type from the list.";
    const specsId = parseSpecsId(input.specsId ?? "");
    if (specsId === null) errors.specsId = "Choose a version from the list.";

    const alert = parseAlert(
      input.alertDrop ?? "",
      input.alertPrice ?? "",
      price.value,
    );
    if ("error" in alert) errors[alert.field] = alert.error;

    if (Object.keys(errors).length > 0) return { ok: false, errors };
    return {
      ok: true,
      listing: new Listing(
        id,
        make,
        model,
        year!,
        price.value!,
        mileage!,
        "url" in photo ? photo.url : undefined,
        "value" in alert ? alert.value : undefined,
        [{ price: price.value!, date: today }],
        undefined,
        isBodyType(bodyType) ? bodyType : undefined,
        specsId ?? undefined,
      ),
    };
  }
}

/** A version id from the list: blank is "Not sure" (undefined), anything else must be a whole number. */
export function parseSpecsId(text: string): number | undefined | null {
  const trimmed = text.trim();
  if (trimmed === "") return undefined;
  return /^\d{1,9}$/.test(trimmed) && Number(trimmed) > 0
    ? Number(trimmed)
    : null;
}

/** Model years run one ahead of the calendar, so next year's cars are allowed. */
export function newestModelYear(): number {
  return new Date().getFullYear() + 1;
}

/** Today's date as YYYY-MM-DD in the user's own time zone. */
export function todayString(): string {
  const now = new Date();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${now.getFullYear()}-${month}-${day}`;
}

/** Checks a required price field. */
export function parsePrice(
  text: string,
): { value: number; error?: never } | { value?: never; error: string } {
  const price = parseNumber(text);
  if (price === null) return { error: "Enter a price in dollars." };
  if (price <= 0 || price > MAX_PRICE)
    return { error: "Price must be more than $0 and at most $1,000,000." };
  return { value: price };
}

/** Checks the optional target price field; blank means no target. */
export function parseTargetPrice(
  text: string,
):
  | { value: number | undefined; error?: never }
  | { value?: never; error: string } {
  if (text.trim() === "") return { value: undefined };
  const target = parseNumber(text);
  if (target === null)
    return { error: "Enter a target in dollars, or leave it blank." };
  if (target <= 0 || target > MAX_PRICE)
    return { error: "Target must be more than $0 and at most $1,000,000." };
  return { value: target };
}

/**
 * The price to alert under, from Add a car's dropdown: no alert, a drop below the asking
 * price, or a price typed in after picking Custom amount. Either way it must be under the
 * asking price, or the alert would go off at once.
 */
function parseAlert(
  drop: string,
  customText: string,
  price: number | undefined,
):
  | { value: number | undefined }
  | { field: "alertDrop" | "alertPrice"; error: string } {
  if (drop === "") return { value: undefined };
  if (drop === CUSTOM_ALERT) {
    const target = parseNumber(customText);
    if (target === null || target <= 0)
      return {
        field: "alertPrice",
        error: "Type the price to be alerted under, like 12,000.",
      };
    if (price !== undefined && target >= price)
      return { field: "alertPrice", error: "Make it lower than the price." };
    return { value: target };
  }
  const amount = Number(drop);
  if (!ALERT_DROPS.includes(amount))
    return { field: "alertDrop", error: "Choose an alert from the list." };
  // Without a valid price there's nothing to subtract from; the price shows its own error.
  if (price === undefined) return { value: undefined };
  if (amount >= price)
    return {
      field: "alertDrop",
      error: "That's more than the price. Choose a smaller drop.",
    };
  return { value: price - amount };
}

/**
 * Parses a number the way people type it: "$14,500" and "62,000" are fine.
 * Blanks and anything JavaScript's Number() would stretch to accept, like "1e5" or "0x7E2", are not.
 */
function parseNumber(text: string): number | null {
  const cleaned = text.replace(/[$,\s]/g, "");
  return /^-?\d+(\.\d+)?$/.test(cleaned) ? Number(cleaned) : null;
}

/**
 * Checks an optional link. Blank is fine; otherwise it must be a well-formed https:// address,
 * which also rules out javascript: links and pages served without encryption.
 */
export function parseListingLink(
  text: string,
): { url: string | undefined } | { error: string } {
  const trimmed = text.trim();
  if (trimmed === "") return { url: undefined };
  if (trimmed.length > MAX_LINK_LENGTH)
    return { error: "That link is too long." };
  let url: URL;
  try {
    url = new URL(trimmed);
  } catch {
    return { error: "Paste a full link, starting with https://" };
  }
  if (url.protocol !== "https:")
    return { error: "Use a secure link that starts with https://" };
  return { url: url.href };
}

/** Why text isn't a US ZIP code ("47901"), or undefined when it is one. */
export function zipCodeError(text: string): string | undefined {
  const zip = text.trim();
  if (zip === "") return "Enter the ZIP code where the car is for sale.";
  if (!isZipCode(zip)) return "Enter a 5-digit ZIP code, like 47901.";
  return undefined;
}

export function isZipCode(text: string): boolean {
  return /^\d{5}$/.test(text.trim());
}

/** What a dealer search says when its ZIP code isn't 5 digits. */
export const SEARCH_ZIP_ERROR = "Enter a 5-digit ZIP code.";

/** True when the search's message is about the ZIP code and the ZIP typed now is valid. */
export function zipErrorFixed(shownError: string, typedZip: string): boolean {
  return shownError.startsWith(SEARCH_ZIP_ERROR) && isZipCode(typedZip);
}

/** crypto.randomUUID only exists on HTTPS and localhost, not when opening the dev server by IP on a phone. */
function newListingId(): string {
  if (typeof crypto.randomUUID === "function") return crypto.randomUUID();
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`;
}

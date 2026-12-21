import { isBodyType } from "./bodyTypes";
import {
  isFoundSource,
  isMarketScores,
  isPriceCheck,
  Listing,
  type CarLocation,
  type PricePoint,
} from "./listing";
import { isChecklist } from "./checklist";
import { isCarSize } from "./garageFit";
import { isFeatureAnswers, isFeatureSources } from "./mustHaves";
import { isInspection } from "./inspection";
import { isQuote } from "./quote";
import { isShopList } from "./service";
import { isVinCheck } from "./vin";
import { isDelivery } from "./delivery";
import { isLoanPlan } from "./loan";
import { isWarranty } from "./warranty";
import { isTestDrive } from "./testDrive";

const STORAGE_KEY = "used-car-compare.listings";

/** Loads saved listings from the browser, skipping any entries that are malformed. */
export function loadListings(): Listing[] {
  try {
    const parsed: unknown = JSON.parse(
      localStorage.getItem(STORAGE_KEY) ?? "[]",
    );
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(isStoredListing)
      .map(
        (stored) =>
          new Listing(
            stored.id,
            stored.make,
            stored.model,
            stored.year,
            stored.price,
            stored.mileage,
            stored.photoUrl,
            stored.targetPrice,
            storedHistory(stored),
            isCarLocation(stored.location) ? stored.location : undefined,
            isBodyType(stored.bodyType) ? stored.bodyType : undefined,
            isSpecsId(stored.specsId) ? stored.specsId : undefined,
            isTestDrive(stored.testDrive) ? stored.testDrive : undefined,
            isChecklist(stored.checklist) ? stored.checklist : undefined,
            isQuote(stored.quote) ? stored.quote : undefined,
            isFeatureAnswers(stored.features) ? stored.features : undefined,
            isCarSize(stored.size) ? stored.size : undefined,
            isVinCheck(stored.vinCheck) ? stored.vinCheck : undefined,
            isShopList(stored.shops) ? stored.shops : undefined,
            isDelivery(stored.delivery) ? stored.delivery : undefined,
            isLoanPlan(stored.loanPlan) ? stored.loanPlan : undefined,
            isWarranty(stored.warranty) ? stored.warranty : undefined,
            isAmount(stored.tankGallons, 100) ? stored.tankGallons : undefined,
            isAmount(stored.rangeMiles, 1000) ? stored.rangeMiles : undefined,
            isFoundSource(stored.found) ? stored.found : undefined,
            isMarketScores(stored.marketScores)
              ? stored.marketScores
              : undefined,
            isFeatureSources(stored.featureSources)
              ? stored.featureSources
              : undefined,
            isPriceCheck(stored.priceCheck) ? stored.priceCheck : undefined,
            isInspection(stored.inspection) ? stored.inspection : undefined,
          ),
      );
  } catch {
    return [];
  }
}

/** Saves listings to the browser. Returns false if the browser refused (for example, private mode). */
export function saveListings(listings: Listing[]): boolean {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(listings));
    return true;
  } catch {
    return false;
  }
}

/** Calls onChange when another tab of the app changes the saved listings. */
export function watchListingsFromOtherTabs(onChange: () => void): void {
  window.addEventListener("storage", (event) => {
    if (event.key === STORAGE_KEY || event.key === null) onChange();
  });
}

interface StoredListing {
  id: string;
  make: string;
  model: string;
  year: number;
  price: number;
  mileage: number;
  photoUrl?: string;
  targetPrice?: number;
  priceHistory?: PricePoint[];
  location?: unknown;
  bodyType?: unknown;
  specsId?: unknown;
  testDrive?: unknown;
  checklist?: unknown;
  quote?: unknown;
  features?: unknown;
  size?: unknown;
  vinCheck?: unknown;
  shops?: unknown;
  delivery?: unknown;
  loanPlan?: unknown;
  warranty?: unknown;
  tankGallons?: unknown;
  rangeMiles?: unknown;
  found?: unknown;
  marketScores?: unknown;
  featureSources?: unknown;
  priceCheck?: unknown;
  inspection?: unknown;
}

/** A saved tank size or range: a positive number no bigger than max. */
function isAmount(value: unknown, max: number): value is number {
  return (
    typeof value === "number" &&
    Number.isFinite(value) &&
    value > 0 &&
    value <= max
  );
}

/**
 * The saved price history, ending at the current price. Cars saved before CarPick kept
 * history (or with a damaged one) start a fresh history at today's price, with no date.
 */
function storedHistory(stored: StoredListing): PricePoint[] {
  const history = (stored.priceHistory ?? []).filter(isPricePoint);
  if (
    history.length === 0 ||
    history[history.length - 1].price !== stored.price
  )
    return [...history, { price: stored.price }];
  return history;
}

function isPricePoint(value: unknown): value is PricePoint {
  if (typeof value !== "object" || value === null) return false;
  const v = value as Record<string, unknown>;
  return (
    typeof v.price === "number" &&
    (v.date === undefined ||
      (typeof v.date === "string" && /^\d{4}-\d{2}-\d{2}$/.test(v.date)))
  );
}

/** A well-formed saved location, so edited storage can't put a pin off the map. */
export function isCarLocation(value: unknown): value is CarLocation {
  if (typeof value !== "object" || value === null) return false;
  const v = value as Record<string, unknown>;
  return (
    typeof v.label === "string" &&
    typeof v.lat === "number" &&
    typeof v.lon === "number" &&
    Math.abs(v.lat) <= 90 &&
    Math.abs(v.lon) <= 180
  );
}

function isStoredListing(value: unknown): value is StoredListing {
  if (typeof value !== "object" || value === null) return false;
  const v = value as Record<string, unknown>;
  return (
    typeof v.id === "string" &&
    typeof v.make === "string" &&
    typeof v.model === "string" &&
    typeof v.year === "number" &&
    typeof v.price === "number" &&
    typeof v.mileage === "number" &&
    isOptionalHttpsLink(v.photoUrl) &&
    (v.targetPrice === undefined || typeof v.targetPrice === "number") &&
    (v.priceHistory === undefined || Array.isArray(v.priceHistory))
  );
}

function isSpecsId(value: unknown): value is number {
  return typeof value === "number" && Number.isInteger(value) && value > 0;
}

/** Stored links were checked when saved, but re-check so edited storage can't inject a javascript: link. */
function isOptionalHttpsLink(value: unknown): boolean {
  return (
    value === undefined ||
    (typeof value === "string" && value.startsWith("https://"))
  );
}

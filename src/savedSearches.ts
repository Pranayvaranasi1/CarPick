import { isBodyType, type BodyType } from "./bodyTypes";

/** A dealer search the user named and saved: its filters, and the listings already seen. */
export interface SavedSearch {
  id: string;
  name: string;
  /** The car type tile picked, or "" for every type. */
  type: BodyType | "";
  make: string;
  model: string;
  zip: string;
  radius: number;
  /** Listings (by VIN) already shown for this search, so newer ones get a "New" badge. */
  seen: readonly string[];
}

/** What a search looks for, without its name or what's been seen. */
export type SearchFilters = Pick<
  SavedSearch,
  "type" | "make" | "model" | "zip" | "radius"
>;

const STORAGE_KEY = "carpick.saved-searches";
export const MAX_SAVED_SEARCHES = 20;
export const MAX_SEARCH_NAME = 40;
/** Plenty for a search's listings; the oldest are forgotten beyond this. */
const MAX_SEEN = 500;

/** "SUVs: BMW X3 near 47901", or "BMW 430i near 10001" with no type picked. */
export function defaultSearchName(
  filters: SearchFilters,
  typeName?: string,
): string {
  const car = `${filters.make} ${filters.model} near ${filters.zip}`;
  return typeName ? `${typeName}: ${car}` : car;
}

/** True when two searches look for the same cars. */
export function sameFilters(a: SearchFilters, b: SearchFilters): boolean {
  return (
    a.type === b.type &&
    a.make === b.make &&
    a.model === b.model &&
    a.zip === b.zip &&
    a.radius === b.radius
  );
}

/**
 * Adds a named search, or says why it can't be saved. Saving with a name already used
 * replaces that search, so the same name never shows twice.
 */
export function addSavedSearch(
  searches: readonly SavedSearch[],
  name: string,
  filters: SearchFilters,
  seen: readonly string[],
  newId: string,
): { searches: SavedSearch[]; saved: SavedSearch } | { error: string } {
  const label = name.trim().replace(/\s+/g, " ");
  if (label === "") return { error: "Give the search a name." };
  if (label.length > MAX_SEARCH_NAME)
    return { error: `Keep the name under ${MAX_SEARCH_NAME} characters.` };
  const sameName = searches.find(
    (search) => search.name.toLowerCase() === label.toLowerCase(),
  );
  if (!sameName && searches.length >= MAX_SAVED_SEARCHES)
    return {
      error: `That's the most saved searches (${MAX_SAVED_SEARCHES}). Delete one first.`,
    };
  const saved: SavedSearch = {
    id: sameName?.id ?? newId,
    name: label,
    ...filters,
    seen: [...new Set(seen)].slice(-MAX_SEEN),
  };
  return {
    searches: sameName
      ? searches.map((search) => (search.id === saved.id ? saved : search))
      : [...searches, saved],
    saved,
  };
}

/** The search with these listings marked as seen, so they aren't "New" next time. */
export function markSeen(
  search: SavedSearch,
  ids: readonly string[],
): SavedSearch {
  const seen = [...new Set([...search.seen, ...ids])];
  return { ...search, seen: seen.slice(-MAX_SEEN) };
}

/** The saved searches, kept between visits; any that don't look right are left out. */
export function loadSavedSearches(): SavedSearch[] {
  try {
    const parsed: unknown = JSON.parse(
      localStorage.getItem(STORAGE_KEY) ?? "[]",
    );
    return Array.isArray(parsed)
      ? parsed.filter(isSavedSearch).slice(0, MAX_SAVED_SEARCHES)
      : [];
  } catch {
    return [];
  }
}

/** Saves the searches; false when this browser won't keep them. */
export function saveSavedSearches(searches: readonly SavedSearch[]): boolean {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(searches));
    return true;
  } catch {
    return false;
  }
}

function isSavedSearch(value: unknown): value is SavedSearch {
  if (typeof value !== "object" || value === null) return false;
  const v = value as Record<string, unknown>;
  const shortText = (x: unknown, max: number) =>
    typeof x === "string" && x.length > 0 && x.length <= max;
  return (
    shortText(v.id, 100) &&
    shortText(v.name, MAX_SEARCH_NAME) &&
    (v.type === "" || isBodyType(v.type)) &&
    shortText(v.make, 40) &&
    shortText(v.model, 40) &&
    typeof v.zip === "string" &&
    /^\d{5}$/.test(v.zip) &&
    typeof v.radius === "number" &&
    [10, 25, 50, 100].includes(v.radius) &&
    Array.isArray(v.seen) &&
    v.seen.length <= MAX_SEEN &&
    v.seen.every((id) => typeof id === "string" && id.length <= 100)
  );
}

const LAST_ZIP_KEY = "carpick.last-search-zip";

/** The ZIP the user last searched dealers near, for "Find similar cars". */
export function loadLastSearchZip(): string | null {
  try {
    const zip = localStorage.getItem(LAST_ZIP_KEY);
    return zip !== null && /^\d{5}$/.test(zip) ? zip : null;
  } catch {
    return null;
  }
}

export function saveLastSearchZip(zip: string): void {
  try {
    if (/^\d{5}$/.test(zip)) localStorage.setItem(LAST_ZIP_KEY, zip);
  } catch {
    // Not kept after a refresh; "Find similar cars" just starts without a ZIP.
  }
}

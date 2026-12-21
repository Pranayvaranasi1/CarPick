import type { NhtsaCategory } from "./bodyTypes";

const MODELS_API =
  "https://vpic.nhtsa.dot.gov/api/vehicles/GetModelsForMakeYear";

// NHTSA files SUVs and minivans as "MPV" and pickups as "truck". Asking for every
// type instead would also return motorcycles and ATVs.
const VEHICLE_TYPES: { name: string; category: NhtsaCategory }[] = [
  { name: "car", category: "car" },
  { name: "multipurpose passenger vehicle (mpv)", category: "mpv" },
  { name: "truck", category: "truck" },
];

const REQUEST_TIMEOUT_MS = 10_000;

const cache = new Map<string, string[]>();
/** For each make and year already loaded, the NHTSA categories each model is listed under. */
const categories = new Map<string, Map<string, Set<NhtsaCategory>>>();

function cacheKey(make: string, year: string): string {
  return `${make.trim().toLowerCase()}|${year}`;
}

/** The models NHTSA lists for a make in any year (for picking a used car of any age), A–Z. */
export function fetchModelsAnyYear(
  make: string,
  fetchFn: typeof fetch = fetch,
): Promise<string[]> {
  return fetchModels(make, ANY_YEAR, fetchFn);
}

/** Stands in for the year to ask NHTSA for every year's models (and to look up their types). */
export const ANY_YEAR = "any";

/** Looks up the models NHTSA lists for a make in a model year, sorted A–Z. */
export async function fetchModels(
  make: string,
  year: string,
  fetchFn: typeof fetch = fetch,
): Promise<string[]> {
  const key = cacheKey(make, year);
  const cached = cache.get(key);
  if (cached) return cached;

  const lists = await Promise.all(
    VEHICLE_TYPES.map(({ name }) =>
      fetchModelNames(
        `${MODELS_API}/make/${encodeURIComponent(make)}${year === ANY_YEAR ? "" : `/modelyear/${encodeURIComponent(year)}`}/vehicletype/${encodeURIComponent(name)}?format=json`,
        fetchFn,
      ),
    ),
  );
  const models = mergeModelNames(lists);
  cache.set(key, models);
  const byModel = new Map<string, Set<NhtsaCategory>>();
  lists.forEach((names, i) => {
    for (const name of names) {
      const model = name.trim().toLowerCase();
      const found = byModel.get(model) ?? new Set<NhtsaCategory>();
      found.add(VEHICLE_TYPES[i].category);
      byModel.set(model, found);
    }
  });
  categories.set(key, byModel);
  return models;
}

async function fetchModelNames(
  url: string,
  fetchFn: typeof fetch,
): Promise<string[]> {
  const response = await fetchFn(url, {
    signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
  });
  if (!response.ok) throw new Error(`NHTSA returned ${response.status}`);
  const body: unknown = await response.json();
  const results =
    typeof body === "object" && body !== null
      ? (body as { Results?: unknown }).Results
      : undefined;
  if (!Array.isArray(results)) throw new Error("Unexpected NHTSA response");
  return results
    .map((result) => (result as { Model_Name?: unknown }).Model_Name)
    .filter((name): name is string => typeof name === "string");
}

/** Every NHTSA category a model (of a make and year already loaded) is listed under. */
export function nhtsaCategories(
  make: string,
  year: string,
  model: string,
): ReadonlySet<NhtsaCategory> | undefined {
  return listedUnder(make, year, model);
}

function listedUnder(
  make: string,
  year: string,
  model: string,
): Set<NhtsaCategory> | undefined {
  return categories.get(cacheKey(make, year))?.get(model.trim().toLowerCase());
}

/** Combines model lists, dropping blanks and duplicates (ignoring case), sorted A–Z. */
export function mergeModelNames(lists: string[][]): string[] {
  const byLowerCase = new Map<string, string>();
  for (const name of lists.flat()) {
    const trimmed = name.trim();
    if (trimmed !== "" && !byLowerCase.has(trimmed.toLowerCase()))
      byLowerCase.set(trimmed.toLowerCase(), trimmed);
  }
  return [...byLowerCase.values()].sort((a, b) =>
    a.localeCompare(b, "en", { numeric: true, sensitivity: "base" }),
  );
}

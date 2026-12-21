import type { ComparisonCell, ComparisonRow } from "./compare";

const SAFETY_API = "https://api.nhtsa.gov/SafetyRatings";
const RECALLS_API = "https://api.nhtsa.gov/recalls/recallsByVehicle";
const REQUEST_TIMEOUT_MS = 10_000;

/** The lowest and highest overall crash-test stars across a model's versions (2-door, 4-door, …). */
export interface StarRange {
  low: number;
  high: number;
}

export interface Recall {
  /** What the recall fixes, like "Fuel pump". */
  part: string;
  /** The year NHTSA received the recall, like "2020". */
  year: string;
}

/** What NHTSA knows about one year, make and model. A null rating means it was never crash-tested. */
export interface SafetyFacts {
  stars: StarRange | null;
  recalls: Recall[];
  /** The crash-tested family the stars came from, like "3 Series" for a 330i, when it differs. */
  ratedAs?: string;
}

/** Where the lookup for a car stands, so the table can say "Loading…" or that NHTSA was unreachable. */
export type SafetyLookup =
  | { status: "loading" }
  | { status: "error" }
  | { status: "done"; facts: SafetyFacts };

export interface CarIdentity {
  year: number;
  make: string;
  model: string;
}

export function safetyKey(car: CarIdentity): string {
  return `${car.year}|${car.make.trim().toLowerCase()}|${car.model.trim().toLowerCase()}`;
}

/** Looks up the crash-test stars and recalls NHTSA has for a model year. */
export async function fetchSafetyFacts(
  car: CarIdentity,
  fetchFn: typeof fetch = fetch,
): Promise<SafetyFacts> {
  const [{ stars, family }, found] = await Promise.all([
    fetchStars(car, fetchFn),
    fetchRecalls(car, [car.model], fetchFn),
  ]);
  // Nothing under the model's own name: the recalls may be filed under its trims ("C300")
  // or under the versions the crash-test database rated ("Silverado 1500").
  const recalls =
    found.length > 0
      ? found
      : await fetchRecalls(
          car,
          [...recallTrims(car.model), ...family],
          fetchFn,
        );
  return family.length > 0 && stars
    ? { stars, recalls, ratedAs: displayName(family) }
    : { stars, recalls };
}

async function getJson(url: string, fetchFn: typeof fetch): Promise<unknown> {
  const response = await fetchFn(url, {
    signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
  });
  if (response.ok) return response.json();
  // The recalls database answers "nothing under that name" with a 400 and an empty result,
  // which means no recalls, not that NHTSA is down.
  if (response.status === 400) {
    const body = (await response.json().catch(() => null)) as {
      Count?: number;
    } | null;
    if (body?.Count === 0) return body;
  }
  throw new Error(`NHTSA returned ${response.status}`);
}

async function fetchStars(
  car: CarIdentity,
  fetchFn: typeof fetch,
): Promise<{ stars: StarRange | null; family: string[] }> {
  const ids = await fetchVehicleIds(car.year, car.make, car.model, fetchFn);
  if (ids.length > 0)
    return { stars: await fetchRatings(ids, fetchFn), family: [] };

  // The crash-test database often names a car by its family ("3 SERIES") where the rest of
  // NHTSA names the trim ("330i"), so look for the family among the models it tested that year.
  const make = encodeURIComponent(car.make.trim());
  const tested = (await getJson(
    `${SAFETY_API}/modelyear/${car.year}/make/${make}`,
    fetchFn,
  )) as { Results?: { Model?: string }[] };
  const family = crashTestFamily(
    car.model,
    (tested.Results ?? []).map((result) => result.Model ?? ""),
  );
  if (family.length === 0) return { stars: null, family };
  const familyIds = (
    await Promise.all(
      family.map((name) => fetchVehicleIds(car.year, car.make, name, fetchFn)),
    )
  ).flat();
  return { stars: await fetchRatings(familyIds, fetchFn), family };
}

/**
 * The crash-tested models that a car's model name belongs to, from the list NHTSA tested:
 * "330i" → "3 SERIES", "C300" → "C-CLASS", "ES" → "ES 350" and "ES 300H", "F150" → "F-150",
 * "F-150" → its cab versions ("F-150 SUPERCAB", "F-150 REGULAR CAB", …).
 */
export function crashTestFamily(model: string, tested: string[]): string[] {
  const squash = (name: string) => name.toUpperCase().replace(/[\s-]/g, "");
  const wanted = squash(model);
  if (wanted === "") return [];

  const sameName = tested.filter((name) => squash(name) === wanted);
  if (sameName.length > 0) return sameName;

  // BMW trims: "330i", "M340i", "540d" belong to the 3 / 5 Series.
  const bmw = wanted.match(/^M?(\d)\d\d[A-Z]*$/);
  // Mercedes trims: "C300", "GLC43", "E350" belong to the C / GLC / E-Class.
  const mercedes = wanted.match(/^([A-Z]{1,3})\d{2,3}[A-Z]*$/);
  const families = [
    bmw && `${bmw[1]}SERIES`,
    mercedes && `${mercedes[1]}CLASS`,
  ];
  for (const familyName of families) {
    const matches = tested.filter((name) => squash(name) === familyName);
    if (familyName && matches.length > 0) return matches;
  }

  const pickupClass = pickupWeightClass(model, tested);
  if (pickupClass.length > 0) return pickupClass;

  // A family name with versions after it: "ES" → "ES 350", "IS" → "IS300",
  // "F-150" → "F-150 SUPERCAB".
  const wantedWords = model.trim().toUpperCase() + " ";
  return tested.filter((name) => {
    const squashed = squash(name);
    return (
      (squashed.startsWith(wanted) &&
        /\d/.test(squashed.charAt(wanted.length))) ||
      name.toUpperCase().startsWith(wantedWords)
    );
  });
}

/**
 * Pickups the crash-test database files by weight class: a plain "Silverado" is the
 * "SILVERADO 1500", while "Silverado HD" is the 2500 and 3500, so one isn't rated as another.
 */
function pickupWeightClass(model: string, tested: string[]): string[] {
  const name = model.trim().toUpperCase();
  const heavyDuty = name.endsWith(" HD");
  const base = heavyDuty ? name.slice(0, -3) : name;
  const classes = heavyDuty ? ["2500", "3500"] : ["1500"];
  return tested.filter((testedName) =>
    classes.some((weight) =>
      new RegExp(`^${escapeRegExp(base)} ${weight}\\b`).test(
        testedName.toUpperCase(),
      ),
    ),
  );
}

function escapeRegExp(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/**
 * The versions the stars came from, for the "Rated as" note: "3 SERIES" → "3 Series",
 * "F-150 SUPER CREW" → "F-150 Super Crew", and past two versions, "… and 3 more".
 * Short codes like ES, GT and HD stay in capitals.
 */
export function displayName(models: string[]): string {
  const names = models.map((name) =>
    name.replace(
      /\b[A-Z]{3,}\b/g,
      (word) => word[0] + word.slice(1).toLowerCase(),
    ),
  );
  if (names.length <= 2) return names.join(", ");
  return `${names.slice(0, 2).join(", ")} and ${names.length - 2} more`;
}

async function fetchVehicleIds(
  year: number,
  make: string,
  model: string,
  fetchFn: typeof fetch,
): Promise<number[]> {
  const versions = (await getJson(
    `${SAFETY_API}/modelyear/${year}/make/${encodeURIComponent(make.trim())}/model/${encodeURIComponent(model.trim())}`,
    fetchFn,
  )) as { Results?: { VehicleId?: number }[] };
  return (versions.Results ?? [])
    .map((version) => version.VehicleId)
    .filter((id): id is number => typeof id === "number");
}

async function fetchRatings(
  ids: number[],
  fetchFn: typeof fetch,
): Promise<StarRange | null> {
  const ratings = await Promise.all(
    ids.map(async (id) => {
      const data = (await getJson(
        `${SAFETY_API}/VehicleId/${id}`,
        fetchFn,
      )) as { Results?: { OverallRating?: string }[] };
      return data.Results?.[0]?.OverallRating;
    }),
  );
  return starRange(ratings);
}

/** The range of overall star ratings, ignoring versions NHTSA lists as "Not Rated". */
export function starRange(ratings: (string | undefined)[]): StarRange | null {
  const stars = ratings
    .map((rating) => Number(rating))
    .filter((value) => Number.isInteger(value) && value >= 1 && value <= 5);
  if (stars.length === 0) return null;
  return { low: Math.min(...stars), high: Math.max(...stars) };
}

/** The model year's recalls filed under any of these names, counting each campaign once. */
async function fetchRecalls(
  car: CarIdentity,
  names: string[],
  fetchFn: typeof fetch,
): Promise<Recall[]> {
  const found = (
    await Promise.all(
      names.map((name) => fetchRecallsNamed(car, name, fetchFn)),
    )
  ).flat();
  // Trims of one family often share a recall.
  const campaigns = new Map<string | NhtsaRecall, NhtsaRecall>();
  for (const recall of found)
    campaigns.set(recall.NHTSACampaignNumber ?? recall, recall);
  return [...campaigns.values()].map((recall) => ({
    part: partName(recall.Component ?? ""),
    year: (recall.ReportReceivedDate ?? "").slice(-4),
  }));
}

interface NhtsaRecall {
  NHTSACampaignNumber?: string;
  Component?: string;
  ReportReceivedDate?: string;
}

async function fetchRecallsNamed(
  car: CarIdentity,
  model: string,
  fetchFn: typeof fetch,
): Promise<NhtsaRecall[]> {
  const params = new URLSearchParams({
    make: car.make.trim(),
    model: model.trim(),
    modelYear: String(car.year),
  });
  const data = (await getJson(`${RECALLS_API}?${params}`, fetchFn)) as {
    results?: NhtsaRecall[];
  };
  return data.results ?? [];
}

/** Mercedes engine numbers the recalls database files trims under, as in "C300" or "E63S". */
const MERCEDES_TRIM_NUMBERS = [
  "200",
  "220",
  "230",
  "250",
  "300",
  "300E",
  "350",
  "350E",
  "400",
  "450",
  "500",
  "550",
  "560",
  "35",
  "43",
  "53",
  "63",
  "63S",
];

/**
 * The trim names the recalls database may file a family under: Mercedes "C-Class" recalls
 * are listed as "C300", "C43" and so on. Other models are already searched by their own name.
 */
export function recallTrims(model: string): string[] {
  const mercedesClass = model
    .toUpperCase()
    .replace(/[\s-]/g, "")
    .match(/^([A-Z]{1,3})CLASS$/);
  if (!mercedesClass) return [];
  return MERCEDES_TRIM_NUMBERS.map((number) => mercedesClass[1] + number);
}

/**
 * Turns NHTSA's component path into a plain name: "FUEL SYSTEM, GASOLINE:DELIVERY:FUEL PUMP"
 * becomes "Fuel pump". Recalls touching several parts list them as "A; B"; the first is used.
 */
export function partName(component: string): string {
  const first = component.split(/;|\|/)[0];
  const last = first.split(":").pop()!.trim().toLowerCase();
  if (last === "") return "Other";
  return last[0].toUpperCase() + last.slice(1);
}

function plural(count: number, word: string): string {
  return `${count} ${count === 1 ? word : `${word}s`}`;
}

function starsText(range: StarRange): string {
  return range.low === range.high
    ? `${plural(range.low, "star")} of 5`
    : `${range.low}–${range.high} stars of 5`;
}

interface FactRowSpec {
  label: string;
  /** The number compared between cars, or null when this car has none. */
  value: (facts: SafetyFacts) => number | null;
  better: "lower" | "higher";
  text: (facts: SafetyFacts) => string;
  missing: string;
  formatGap: (gap: number) => string;
  note?: (facts: SafetyFacts) => string | undefined;
  list?: (facts: SafetyFacts) => string[] | undefined;
}

const FACT_ROWS: FactRowSpec[] = [
  {
    label: "Safety rating",
    // A model whose versions differ is judged by its weakest one.
    value: (facts) => facts.stars?.low ?? null,
    better: "higher",
    text: (facts) => starsText(facts.stars!),
    missing: "Not crash-tested",
    formatGap: (gap) => `${plural(gap, "star")} lower`,
    note: (facts) => {
      const notes = [
        facts.ratedAs && `Rated as ${facts.ratedAs}`,
        facts.stars &&
          facts.stars.low !== facts.stars.high &&
          "Varies by version (2-door, 4-door, …)",
      ].filter(Boolean);
      return notes.length > 0 ? notes.join(" · ") : undefined;
    },
  },
  {
    label: "Recalls",
    value: (facts) => facts.recalls.length,
    better: "lower",
    text: (facts) =>
      facts.recalls.length === 0
        ? "No recalls"
        : plural(facts.recalls.length, "recall"),
    missing: "",
    formatGap: (gap) => `+${gap}`,
    list: (facts) =>
      facts.recalls.length === 0
        ? undefined
        : facts.recalls.map((recall) =>
            recall.year ? `${recall.part} (${recall.year})` : recall.part,
          ),
  },
];

/**
 * Builds the NHTSA rows of the comparison, one cell per car in the order given. Green marks
 * the best only once at least two cars have that fact, so a car isn't "best" just because
 * the others are still loading or were never rated.
 */
export function safetyRows(lookups: SafetyLookup[]): ComparisonRow[] {
  return FACT_ROWS.map((row) => {
    const values = lookups.map((lookup) =>
      lookup.status === "done" ? row.value(lookup.facts) : null,
    );
    const known = values.filter((value): value is number => value !== null);
    const best =
      known.length < 2
        ? null
        : row.better === "lower"
          ? Math.min(...known)
          : Math.max(...known);
    return {
      label: row.label,
      cells: lookups.map((lookup, i): ComparisonCell => {
        if (lookup.status === "loading")
          return { text: "Loading…", isBest: false };
        if (lookup.status === "error")
          return { text: "Couldn't reach NHTSA", isBest: false };
        const value = values[i];
        if (value === null) return { text: row.missing, isBest: false };
        const cell: ComparisonCell = {
          text: row.text(lookup.facts),
          isBest: value === best,
          note: row.note?.(lookup.facts),
          list: row.list?.(lookup.facts),
        };
        if (best !== null && value !== best)
          cell.behind = row.formatGap(Math.abs(value - best));
        return cell;
      }),
    };
  });
}

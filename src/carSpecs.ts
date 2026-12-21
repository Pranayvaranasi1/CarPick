import type { ComparisonCell, ComparisonRow } from "./compare";
import type { CarIdentity } from "./carSafety";

/** fueleconomy.gov's free web service from the US Department of Energy and EPA. */
const SPECS_API = "https://www.fueleconomy.gov/ws/rest/vehicle";
const REQUEST_TIMEOUT_MS = 10_000;
/** fueleconomy.gov splits some models into many entries; cap the lookups so one car can't send dozens. */
const MAX_MODELS = 8;
const MAX_VERSIONS = 24;

/** One engine and transmission combination fueleconomy.gov lists for a model year. */
export interface SpecVersion {
  /** fueleconomy.gov's vehicle id, saved with the car when the user picks this version. */
  id: number;
  /** What the version list shows, like "Civic 4Dr · Auto (variable gear ratios), 4 cyl, 2.0 L". */
  label: string;
}

/** The specs of one version, in the words CarPick shows. */
export interface CarSpecs {
  id: number;
  engine: string;
  transmission: string;
  drive: string;
  fuel: string;
  /** Miles per gallon, or MPGe for electric cars. */
  cityMpg: number;
  highwayMpg: number;
  combinedMpg: number;
  /** EPA's estimate of a year's fuel or electricity, in dollars. */
  annualFuelCost: number;
  /** Miles per charge, for electric cars only. */
  electricRange?: number;
  isElectric: boolean;
  vehicleClass: string;
}

/**
 * Where the specs lookup for a car stands. "done" holds one version when the user picked it,
 * every version when they didn't (shown as ranges), or none when fueleconomy.gov has no match.
 */
export type SpecsLookup =
  | { status: "loading" }
  | { status: "error" }
  | { status: "done"; specs: CarSpecs[] };

/** The key specs are cached under: the car, plus the version if one was picked. */
export function specsKey(car: CarIdentity, versionId?: number): string {
  return `${car.year}|${car.make.trim().toLowerCase()}|${car.model.trim().toLowerCase()}|${versionId ?? "any"}`;
}

/**
 * Which of fueleconomy.gov's model names belong to a model as NHTSA names it. fueleconomy.gov
 * splits models by body or drive ("Civic 4Dr", "F150 Pickup 2WD"), so a name counts when it
 * starts with the model, ignoring case and hyphens, followed by the end or a space.
 */
export function matchingModels(names: string[], model: string): string[] {
  const simplify = (text: string) =>
    text.trim().toLowerCase().replace(/-/g, "");
  const wanted = simplify(model);
  if (wanted === "") return [];
  return names.filter((name) => {
    const candidate = simplify(name);
    return (
      candidate === wanted ||
      (candidate.startsWith(wanted) &&
        /^\W/.test(candidate.slice(wanted.length)))
    );
  });
}

/** Every version fueleconomy.gov lists for a year, make and model; empty when it has none. */
export async function fetchVersions(
  car: CarIdentity,
  fetchFn: typeof fetch = fetch,
): Promise<SpecVersion[]> {
  const modelNames = menuItems(
    await getJson(
      `${SPECS_API}/menu/model?${new URLSearchParams({ year: String(car.year), make: car.make.trim() })}`,
      fetchFn,
    ),
  ).map((item) => item.text);
  const models = matchingModels(modelNames, car.model).slice(0, MAX_MODELS);
  const perModel = await Promise.all(
    models.map(async (model) =>
      menuItems(
        await getJson(
          `${SPECS_API}/menu/options?${new URLSearchParams({ year: String(car.year), make: car.make.trim(), model })}`,
          fetchFn,
        ),
      ).map((item) => ({
        id: Number(item.value),
        label: models.length > 1 ? `${model} · ${item.text}` : item.text,
      })),
    ),
  );
  return perModel
    .flat()
    .filter((version) => Number.isInteger(version.id) && version.id > 0);
}

/** The specs of one version, by its fueleconomy.gov id. */
export async function fetchSpecs(
  id: number,
  fetchFn: typeof fetch = fetch,
): Promise<CarSpecs> {
  const specs = specsFromRecord(
    id,
    await getJson(`${SPECS_API}/${id}`, fetchFn),
  );
  if (specs === null) throw new Error(`No specs for vehicle ${id}`);
  return specs;
}

/**
 * The specs for a car: just the picked version, or every version (up to a limit) when none
 * was picked, so the table can show ranges.
 */
export async function fetchCarSpecs(
  car: CarIdentity,
  versionId: number | undefined,
  fetchFn: typeof fetch = fetch,
): Promise<CarSpecs[]> {
  if (versionId !== undefined) return [await fetchSpecs(versionId, fetchFn)];
  const versions = (await fetchVersions(car, fetchFn)).slice(0, MAX_VERSIONS);
  return Promise.all(
    versions.map((version) => fetchSpecs(version.id, fetchFn)),
  );
}

/** Turns fueleconomy.gov's record for a vehicle into CarPick's specs, or null if it isn't one. */
export function specsFromRecord(id: number, record: unknown): CarSpecs | null {
  if (typeof record !== "object" || record === null) return null;
  const r = record as Record<string, unknown>;
  const text = (key: string) => (typeof r[key] === "string" ? r[key] : "");
  const number = (key: string) => {
    const value = Number(text(key));
    return Number.isFinite(value) ? value : 0;
  };
  const combinedMpg = number("comb08");
  if (combinedMpg <= 0) return null;
  const isElectric = text("atvType") === "EV";
  const range = number("range");
  return {
    id,
    engine: engineText(r, isElectric),
    transmission: transmissionText(text("trany")),
    drive: text("drive") || "Not listed",
    fuel: text("fuelType1") || "Not listed",
    cityMpg: number("city08"),
    highwayMpg: number("highway08"),
    combinedMpg,
    annualFuelCost: number("fuelCost08"),
    electricRange: isElectric && range > 0 ? range : undefined,
    isElectric,
    vehicleClass: text("VClass") || "Not listed",
  };
}

/** "4 cyl, 1.5 L turbo", "6 cyl, 3.5 L hybrid", or "Electric motor". */
function engineText(r: Record<string, unknown>, isElectric: boolean): string {
  if (isElectric) return "Electric motor";
  const cylinders = String(r.cylinders ?? "");
  const liters = String(r.displ ?? "");
  const parts = [
    cylinders && `${cylinders} cyl`,
    liters && `${Number(liters).toFixed(1)} L`,
  ].filter(Boolean);
  let engine = parts.join(", ") || "Not listed";
  if (r.tCharger === "T" || r.tCharger === true) engine += " turbo";
  if (r.sCharger === "S") engine += " supercharged";
  const kind = String(r.atvType ?? "");
  if (kind === "Hybrid") engine += " hybrid";
  else if (kind === "Plug-in Hybrid") engine += " plug-in hybrid";
  return engine;
}

/** "Automatic (variable gear ratios)" → "Automatic (CVT)", "Manual 6-spd" → "Manual (6-speed)". */
export function transmissionText(raw: string): string {
  const trimmed = raw.trim();
  if (trimmed === "") return "Not listed";
  const kind = /^auto/i.test(trimmed)
    ? "Automatic"
    : /^man/i.test(trimmed)
      ? "Manual"
      : trimmed;
  if (/variable gear/i.test(trimmed)) return `${kind} (CVT)`;
  const gears = trimmed.match(/(\d+)/);
  return gears ? `${kind} (${gears[1]}-speed)` : kind;
}

interface MenuItem {
  text: string;
  value: string;
}

/** fueleconomy.gov answers a list as an array, a single item, or null when there are none. */
function menuItems(json: unknown): MenuItem[] {
  if (typeof json !== "object" || json === null) return [];
  const items = (json as { menuItem?: unknown }).menuItem;
  const list = Array.isArray(items) ? items : items ? [items] : [];
  return list.filter(
    (item): item is MenuItem =>
      typeof item === "object" &&
      item !== null &&
      typeof (item as MenuItem).text === "string" &&
      typeof (item as MenuItem).value === "string",
  );
}

async function getJson(url: string, fetchFn: typeof fetch): Promise<unknown> {
  const response = await fetchFn(url, {
    headers: { Accept: "application/json" },
    signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
  });
  if (!response.ok)
    throw new Error(`fueleconomy.gov answered ${response.status}`);
  return response.json();
}

interface SpecRowSpec {
  label: string;
  /** A number to find the best by; absent for rows that are only described, like Engine. */
  value?: (specs: CarSpecs) => number;
  better?: "lower" | "higher";
  text: (specs: CarSpecs) => string;
  /** Text for a range across versions, like "29–36 mpg". */
  rangeText?: (low: number, high: number, specs: CarSpecs[]) => string;
  formatGap?: (gap: number) => string;
  /** Skip the row when no compared car has it, like Electric range for gas cars. */
  onlyIf?: (specs: CarSpecs) => boolean;
}

const mpgUnit = (specs: CarSpecs[]) =>
  specs.every((s) => s.isElectric) ? "MPGe" : "mpg";
const mpgRow = (
  label: string,
  pick: (specs: CarSpecs) => number,
): SpecRowSpec => ({
  label,
  value: pick,
  better: "higher",
  text: (specs) => `${pick(specs)} ${specs.isElectric ? "MPGe" : "mpg"}`,
  rangeText: (low, high, specs) =>
    `${low === high ? low : `${low}–${high}`} ${mpgUnit(specs)}`,
  formatGap: (gap) => `−${Math.round(gap)}`,
});

const SPEC_ROWS: SpecRowSpec[] = [
  { label: "Engine", text: (s) => s.engine },
  { label: "Transmission", text: (s) => s.transmission },
  { label: "Drive", text: (s) => s.drive },
  { label: "Fuel", text: (s) => s.fuel },
  mpgRow("MPG city", (s) => s.cityMpg),
  mpgRow("MPG highway", (s) => s.highwayMpg),
  mpgRow("MPG combined", (s) => s.combinedMpg),
  {
    label: "Fuel cost per year",
    value: (s) => s.annualFuelCost,
    better: "lower",
    text: (s) => `${dollars(s.annualFuelCost)}/yr`,
    rangeText: (low, high) =>
      low === high
        ? `${dollars(low)}/yr`
        : `${dollars(low)}–${dollars(high)}/yr`,
    formatGap: (gap) => `+${dollars(gap)}`,
  },
  {
    label: "Electric range",
    value: (s) => s.electricRange ?? 0,
    better: "higher",
    text: (s) => `${s.electricRange} mi`,
    rangeText: (low, high) =>
      low === high ? `${low} mi` : `${low}–${high} mi`,
    formatGap: (gap) => `−${Math.round(gap)} mi`,
    onlyIf: (s) => s.electricRange !== undefined,
  },
  { label: "Class", text: (s) => s.vehicleClass },
];

function dollars(amount: number): string {
  return `$${Math.round(amount).toLocaleString("en-US")}`;
}

/**
 * The Specs rows of the comparison table, one cell per car. A car with several versions shows
 * the range across them, and the best is judged by the middle of each range. Text rows list
 * each distinct value. Rows only electric cars have are left out when none of them is electric.
 */
export function specRows(lookups: SpecsLookup[]): ComparisonRow[] {
  const allSpecs = lookups.flatMap((lookup) =>
    lookup.status === "done" ? lookup.specs : [],
  );
  return SPEC_ROWS.filter(
    (row) => !row.onlyIf || allSpecs.some(row.onlyIf),
  ).map((row) => {
    const middles = lookups.map((lookup) => {
      if (lookup.status !== "done" || !row.value) return null;
      const values = usable(row, lookup.specs).map(row.value);
      if (values.length === 0) return null;
      return (Math.min(...values) + Math.max(...values)) / 2;
    });
    const known = middles.filter((m): m is number => m !== null);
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
          return { text: "Couldn't reach fueleconomy.gov", isBest: false };
        if (lookup.specs.length === 0)
          return { text: "Specs not found", isBest: false };
        const specs = usable(row, lookup.specs);
        if (specs.length === 0) return { text: "—", isBest: false };
        const cell: ComparisonCell = {
          text: cellText(row, specs),
          isBest: best !== null && middles[i] === best,
        };
        if (new Set(specs.map(row.text)).size > 1)
          cell.note = "Varies by version";
        const middle = middles[i];
        if (
          best !== null &&
          middle !== null &&
          middle !== best &&
          row.formatGap
        )
          cell.behind = row.formatGap(Math.abs(middle - best));
        return cell;
      }),
    };
  });
}

function usable(row: SpecRowSpec, specs: CarSpecs[]): CarSpecs[] {
  return row.onlyIf ? specs.filter(row.onlyIf) : specs;
}

function cellText(row: SpecRowSpec, specs: CarSpecs[]): string {
  if (specs.length === 1 || !row.value || !row.rangeText) {
    const distinct = [...new Set(specs.map(row.text))];
    return distinct.length <= 3
      ? distinct.join(" or ")
      : `${distinct.slice(0, 3).join(", ")} or ${distinct.length - 3} more`;
  }
  const values = specs.map(row.value);
  return row.rangeText(Math.min(...values), Math.max(...values), specs);
}

/** A lowest-to-highest span of one spec across a car's versions; equal ends for one version. */
export interface Span {
  low: number;
  high: number;
}

/** What a card's Specs dropdown shows: three headline numbers, two MPG bars and two summary lines. */
export interface SpecsSummary {
  combinedMpg: string;
  /** "mpg", or "MPGe" when every version is electric. */
  mpgUnit: string;
  fuelCost: string;
  drive: string;
  city: Span;
  highway: Span;
  /** Where a full MPG bar ends: 60 mpg for gas cars, 150 MPGe for electric ones. */
  mpgScale: number;
  /** "4 cyl, 2.5 L · Automatic (8-speed)". */
  engineLine: string;
  /** "Regular gas · Midsize car", or "Electric · 358 mi range · Midsize car". */
  fuelLine: string;
  /** True when the car was saved without a version and its versions differ. */
  varies: boolean;
}

/** Sums up a car's specs for its card; null when there are none. */
export function specsSummary(specs: CarSpecs[]): SpecsSummary | null {
  if (specs.length === 0) return null;
  const span = (pick: (s: CarSpecs) => number): Span => {
    const values = specs.map(pick);
    return { low: Math.min(...values), high: Math.max(...values) };
  };
  const spanText = (
    { low, high }: Span,
    format: (value: number) => string = String,
  ) => (low === high ? format(low) : `${format(low)}–${format(high)}`);
  const allElectric = specs.every((s) => s.isElectric);
  const combined = span((s) => s.combinedMpg);
  const fuelCost = span((s) => s.annualFuelCost);
  const engines = distinct(
    specs.map((s) => s.engine),
    "engines",
  );
  const transmissions = distinct(
    specs.map((s) => s.transmission),
    "transmissions",
  );
  const fuels = distinct(
    specs.map((s) => fuelName(s.fuel)),
    "fuels",
  );
  const ranges = specs.flatMap((s) =>
    s.electricRange === undefined ? [] : [s.electricRange],
  );
  const rangeText =
    ranges.length === 0
      ? []
      : [
          `${spanText({ low: Math.min(...ranges), high: Math.max(...ranges) })} mi range`,
        ];
  const classes = distinct(
    specs.map((s) => className(s.vehicleClass)),
    "sizes",
  );
  const varies =
    specs.length > 1 &&
    new Set(specs.map((s) => `${s.engine}|${s.transmission}|${s.combinedMpg}`))
      .size > 1;
  return {
    combinedMpg: spanText(combined),
    mpgUnit: allElectric ? "MPGe" : "mpg",
    fuelCost: spanText(fuelCost, dollars),
    drive: distinct(
      specs.map((s) => driveShort(s.drive)),
      "drives",
      "/",
    ),
    city: span((s) => s.cityMpg),
    highway: span((s) => s.highwayMpg),
    mpgScale: allElectric ? 150 : 60,
    engineLine: `${engines} · ${transmissions}`,
    fuelLine: [fuels, ...rangeText, classes].join(" · "),
    varies,
  };
}

/** The different values, joined; more than two become a count like "3 engines". */
function distinct(values: string[], plural: string, joiner = " or "): string {
  const unique = [...new Set(values)];
  return unique.length <= 2
    ? unique.join(joiner)
    : `${unique.length} ${plural}`;
}

/** "Front-Wheel Drive" → "FWD", "4-Wheel or All-Wheel Drive" → "4WD/AWD". */
export function driveShort(drive: string): string {
  const d = drive.toLowerCase();
  if (d.includes("front")) return "FWD";
  if (d.includes("rear")) return "RWD";
  if (d.includes("4-wheel") && d.includes("all-wheel")) return "4WD/AWD";
  if (d.includes("all-wheel")) return "AWD";
  if (d.includes("4-wheel")) return "4WD";
  return drive;
}

/** "Regular Gasoline" → "Regular gas", "Electricity" → "Electric". */
function fuelName(fuel: string): string {
  if (fuel === "Electricity") return "Electric";
  return fuel.replace(/ Gasoline$/, " gas");
}

/** "Midsize Cars" → "Midsize car"; other classes, like "Small Pickup Trucks 2WD", stay as they are. */
function className(vehicleClass: string): string {
  return vehicleClass.replace(/ Cars$/, " car");
}

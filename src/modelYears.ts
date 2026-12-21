import type { StarRange } from "./carSafety";
import { driveShort, type CarSpecs } from "./carSpecs";

/** What fueleconomy.gov and NHTSA list for one model year; null specs means none were found. */
export interface ModelYear {
  year: number;
  specs: CarSpecs[] | null;
  /** NHTSA's overall crash stars for the year, or null when it wasn't tested or couldn't be loaded. */
  stars: StarRange | null;
  /** True when fueleconomy.gov couldn't be reached for this year, so "no specs" isn't known. */
  specsUnreachable?: true;
}

/**
 * Why there's no timeline to show, or null when there is one. An outage must not read as
 * "this model has no data", or people would think CarPick doesn't know their car.
 */
export function modelYearsProblem(years: readonly ModelYear[]): string | null {
  if (versionKeys(years).length > 0) return null;
  return years.some((year) => year.specsUnreachable)
    ? "Couldn't reach fueleconomy.gov. Try again later."
    : "fueleconomy.gov has nothing for this model in these years.";
}

/** How many years before and after the car's own year the timeline shows. */
export const YEARS_BEFORE = 4;
export const YEARS_AFTER = 3;

/** A combined-MPG change this small is noise between versions, not a real change. */
const MPG_CHANGE = 2;

/**
 * A "version" across years: the same engine and drive, like "4 cyl, 2.5 L · FWD". Trims with
 * that engine share it; fueleconomy.gov doesn't split models any finer.
 */
export function versionKey(specs: CarSpecs): string {
  return `${specs.engine} · ${driveShort(specs.drive)}`;
}

/** Every version offered in any of the years, most common first. */
export function versionKeys(years: readonly ModelYear[]): string[] {
  const counts = new Map<string, number>();
  for (const { specs } of years)
    for (const key of new Set((specs ?? []).map(versionKey)))
      counts.set(key, (counts.get(key) ?? 0) + 1);
  return [...counts.entries()]
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .map(([key]) => key);
}

export interface YearSummary {
  year: number;
  /** False when this version wasn't sold that year (or the year has no data). */
  offered: boolean;
  /** Whether fueleconomy.gov had anything for the year at all. */
  known: boolean;
  transmissions: string[];
  /** Best combined MPG among this version's listings that year. */
  mpg: number | null;
  stars: StarRange | null;
  /** What changed from the year before, in plain words. */
  changes: string[];
}

/** One version's years, each with what changed from the year before. */
export function versionTimeline(
  years: readonly ModelYear[],
  key: string,
): YearSummary[] {
  const summaries: YearSummary[] = [];
  let previous: YearSummary | null = null;
  for (const { year, specs, stars } of [...years].sort(
    (a, b) => a.year - b.year,
  )) {
    const mine = (specs ?? []).filter((s) => versionKey(s) === key);
    const summary: YearSummary = {
      year,
      offered: mine.length > 0,
      known: specs !== null,
      transmissions: [...new Set(mine.map((s) => s.transmission))].sort(),
      mpg: mine.length > 0 ? Math.max(...mine.map((s) => s.combinedMpg)) : null,
      stars,
      changes: [],
    };
    if (previous?.known && summary.known)
      summary.changes = changesBetween(previous, summary);
    summaries.push(summary);
    previous = summary;
  }
  return summaries;
}

function changesBetween(before: YearSummary, after: YearSummary): string[] {
  if (!before.offered && after.offered) return ["First year for this version"];
  if (before.offered && !after.offered) return ["No longer offered"];
  if (!after.offered) return [];
  const changes: string[] = [];
  if (before.transmissions.join() !== after.transmissions.join())
    changes.push(
      `New transmission: ${after.transmissions.join(" or ")} (was ${before.transmissions.join(" or ")})`,
    );
  const mpgGain = after.mpg! - before.mpg!;
  if (Math.abs(mpgGain) >= MPG_CHANGE)
    changes.push(
      `${mpgGain > 0 ? "+" : "−"}${Math.abs(mpgGain)} mpg combined (${before.mpg} → ${after.mpg})`,
    );
  const starsBefore = starText(before.stars);
  const starsAfter = starText(after.stars);
  if (starsBefore && starsAfter && starsBefore !== starsAfter)
    changes.push(`Crash rating ${starsAfter} (was ${starsBefore})`);
  return changes;
}

/** "5★" or "4–5★". */
export function starText(stars: StarRange | null): string | null {
  if (stars === null) return null;
  return stars.low === stars.high
    ? `${stars.low}★`
    : `${stars.low}–${stars.high}★`;
}

/**
 * What paying for a newer year gets, compared with the car's own year: every change in the
 * years after it, or a plain note that nothing in the data changes.
 */
export function newerYearGains(
  timeline: readonly YearSummary[],
  carYear: number,
): string[] {
  const later = timeline.filter((y) => y.year > carYear && y.known);
  const gains = later.flatMap((y) =>
    y.changes.map((change) => `${y.year}: ${change}`),
  );
  if (gains.length > 0) return gains;
  if (later.length === 0) return [];
  return [
    `Nothing in the engine, transmission, MPG or crash rating changes from ${carYear} to ${later.at(-1)!.year} for this version, so a newer one mainly gets you fewer miles and a newer car.`,
  ];
}

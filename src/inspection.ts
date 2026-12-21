import { formatPrice } from "./format";
import type { Listing } from "./listing";
import { quoteTotals } from "./quote";

/** One thing the mechanic found that needs fixing, and what it would cost. */
export interface Repair {
  name: string;
  cost: number;
  /** Needs doing right away, so it counts toward what the car really costs. */
  urgent: boolean;
}

/** What a mechanic's pre-purchase inspection found for one car. */
export interface Inspection {
  notes: string;
  repairs: Repair[];
  /** The day it was saved (YYYY-MM-DD). */
  date: string;
}

/** The Inspection tab's boxes, as typed. */
export interface InspectionInput {
  notes: string;
  repairs: { name: string; cost: string; urgent: boolean }[];
}

export interface InspectionErrors {
  notes?: string;
  /** An error for a repair row, by its position. */
  repairs: Record<number, string>;
}

export const MAX_REPAIRS = 20;
const MAX_NOTES = 2000;
const MAX_REPAIR_NAME = 80;
const MAX_REPAIR_COST = 100_000;

/**
 * Checks the Inspection tab, or says what's wrong. Repair rows left fully blank are skipped;
 * a repair needs a name and a cost in dollars. Null means nothing was entered at all.
 */
export function parseInspection(
  input: InspectionInput,
  today: string,
):
  | { ok: true; inspection: Inspection | null }
  | { ok: false; errors: InspectionErrors } {
  const errors: InspectionErrors = { repairs: {} };
  const notes = input.notes.trim();
  if (notes.length > MAX_NOTES)
    errors.notes = `Keep the notes under ${MAX_NOTES.toLocaleString("en-US")} characters.`;
  const repairs: Repair[] = [];
  input.repairs.forEach((row, i) => {
    const name = row.name.trim();
    const costText = row.cost.trim().replace(/[$,\s]/g, "");
    if (name === "" && costText === "") return;
    const cost = /^\d+(\.\d{1,2})?$/.test(costText) ? Number(costText) : null;
    if (name === "") errors.repairs[i] = "Say what the repair is.";
    else if (name.length > MAX_REPAIR_NAME)
      errors.repairs[i] = "Use a shorter description.";
    else if (cost === null || cost > MAX_REPAIR_COST)
      errors.repairs[i] = "Enter the estimate in dollars, like 450.";
    else repairs.push({ name, cost, urgent: row.urgent });
  });
  if (repairs.length > MAX_REPAIRS)
    errors.repairs[MAX_REPAIRS] = `Up to ${MAX_REPAIRS} repairs.`;
  if (errors.notes || Object.keys(errors.repairs).length > 0)
    return { ok: false, errors };
  if (notes === "" && repairs.length === 0)
    return { ok: true, inspection: null };
  return { ok: true, inspection: { notes, repairs, date: today } };
}

/** A well-formed saved inspection, so edited storage can't break a card. */
export function isInspection(value: unknown): value is Inspection {
  if (typeof value !== "object" || value === null) return false;
  const v = value as Record<string, unknown>;
  return (
    typeof v.notes === "string" &&
    v.notes.length <= MAX_NOTES &&
    typeof v.date === "string" &&
    Array.isArray(v.repairs) &&
    v.repairs.length <= MAX_REPAIRS &&
    v.repairs.every(
      (r) =>
        typeof r === "object" &&
        r !== null &&
        typeof (r as Repair).name === "string" &&
        typeof (r as Repair).cost === "number" &&
        Number.isFinite((r as Repair).cost) &&
        (r as Repair).cost >= 0 &&
        (r as Repair).cost <= MAX_REPAIR_COST &&
        typeof (r as Repair).urgent === "boolean",
    )
  );
}

/** What the urgent repairs add up to, and what the rest (that can wait) add up to. */
export function repairTotals(inspection: Inspection | undefined): {
  urgent: number;
  urgentCount: number;
  later: number;
} {
  const repairs = inspection?.repairs ?? [];
  const urgent = repairs.filter((r) => r.urgent);
  return {
    urgent: sum(urgent.map((r) => r.cost)),
    urgentCount: urgent.length,
    later: sum(repairs.filter((r) => !r.urgent).map((r) => r.cost)),
  };
}

/**
 * What a car really costs once the urgent repairs are done: the dealer's out-the-door price
 * when there's a quote, else the asking price, plus the urgent repairs.
 */
export function totalAfterRepairs(listing: Listing): {
  base: number;
  /** True when the base is the dealer's out-the-door price, not the asking price. */
  fromQuote: boolean;
  urgent: number;
  total: number;
} {
  const fromQuote = listing.quote !== undefined;
  const base = listing.quote
    ? quoteTotals(listing.quote).outTheDoor
    : listing.price;
  const { urgent } = repairTotals(listing.inspection);
  return { base, fromQuote, urgent, total: cents(base + urgent) };
}

/**
 * Compare's note when the car that looks cheapest stops being cheapest once urgent repairs
 * are added: "The 2019 Honda Civic costs $1,500 less up front, but $100 more after urgent
 * repairs than the 2020 Toyota Corolla." Null when there's no such surprise.
 */
export function cheaperBeforeRepairsNote(
  listings: readonly Listing[],
): string | null {
  if (listings.length < 2) return null;
  if (!listings.some((l) => repairTotals(l.inspection).urgent > 0)) return null;
  const cars = listings.map((listing) => ({
    listing,
    ...totalAfterRepairs(listing),
  }));
  const cheapestBefore = [...cars].sort((a, b) => a.base - b.base)[0];
  const cheapestAfter = [...cars].sort((a, b) => a.total - b.total)[0];
  if (
    cheapestBefore === cheapestAfter ||
    cheapestBefore.total <= cheapestAfter.total
  )
    return null;
  const upFront = Math.round(cheapestAfter.base - cheapestBefore.base);
  const after = Math.round(cheapestBefore.total - cheapestAfter.total);
  const looks =
    upFront > 0
      ? `costs ${formatPrice(upFront)} less up front`
      : "costs the same up front";
  return `The ${cheapestBefore.listing.title} ${looks}, but ${formatPrice(after)} more after urgent repairs than the ${cheapestAfter.listing.title}.`;
}

function sum(values: number[]): number {
  return cents(values.reduce((total, value) => total + value, 0));
}

function cents(amount: number): number {
  return Math.round(amount * 100) / 100;
}

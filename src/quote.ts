import { formatPrice } from "./format";
import type { Listing } from "./listing";
import { monthlyPayment } from "./loan";

/** An extra the dealer adds, like paint protection. */
export interface AddOn {
  name: string;
  price: number;
}

/** A dealer's written quote for a car. */
export interface Quote {
  salePrice: number;
  docFee: number;
  addOns: AddOn[];
  /** Sales tax rate, as a percent like 6.25. */
  taxPercent: number;
  /** Title, registration and plates: not taxed. */
  titleFees: number;
  downPayment: number;
  /** Loan length in months; unused when nothing is borrowed. */
  months: number;
  /** The loan's APR, as a percent. */
  apr: number;
  /** The day the quote was saved (YYYY-MM-DD). */
  date: string;
}

/** The Quote tab's boxes, as typed. */
export interface QuoteInput {
  salePrice: string;
  docFee: string;
  addOns: { name: string; price: string }[];
  taxPercent: string;
  titleFees: string;
  downPayment: string;
  months: string;
  apr: string;
}

type QuoteField = Exclude<keyof QuoteInput, "addOns">;
export interface QuoteErrors {
  fields: Partial<Record<QuoteField, string>>;
  /** An error for an add-on row, by its position. */
  addOns: Record<number, string>;
}

export interface QuoteTotals {
  /** What sales tax applies to: price, doc fee and add-ons. */
  taxable: number;
  addOnTotal: number;
  tax: number;
  /** Everything due to drive it away: taxable amount, tax and title fees. */
  outTheDoor: number;
  borrowed: number;
  monthly: number;
  totalInterest: number;
  /** Down payment plus every monthly payment. */
  totalPaid: number;
}

const MAX_DOLLARS = 1_000_000;
const MAX_TAX = 15;
const MAX_APR = 40;
const MAX_MONTHS = 96;
export const MAX_ADD_ONS = 20;
const MAX_ADD_ON_NAME = 60;

/**
 * Checks the Quote tab and builds the quote, or says what's wrong. The sale price is required;
 * blank fees, tax and down payment count as 0. A loan length and APR are only needed when
 * something is borrowed. Add-on rows left fully blank are skipped.
 */
export function parseQuote(
  input: QuoteInput,
  today: string,
): { ok: true; quote: Quote } | { ok: false; errors: QuoteErrors } {
  const errors: QuoteErrors = { fields: {}, addOns: {} };
  const money = (field: QuoteField, required = false): number => {
    const text = input[field].trim();
    if (text === "" && !required) return 0;
    const value = parseNumber(text, /[$,\s]/g);
    if (
      value === null ||
      value < 0 ||
      value > MAX_DOLLARS ||
      (required && value === 0)
    ) {
      errors.fields[field] = required
        ? "Enter the dealer's price, like 17,000."
        : "Enter dollars, like 799, or leave it blank.";
      return 0;
    }
    return value;
  };

  const salePrice = money("salePrice", true);
  const docFee = money("docFee");
  const titleFees = money("titleFees");
  const downPayment = money("downPayment");

  const taxText = input.taxPercent.trim();
  const taxPercent = taxText === "" ? 0 : parseNumber(taxText, /[%\s]/g);
  if (taxPercent === null || taxPercent > MAX_TAX)
    errors.fields.taxPercent = `Enter a tax rate between 0 and ${MAX_TAX}%, like 6.25.`;

  const addOns: AddOn[] = [];
  input.addOns.forEach((row, i) => {
    const name = row.name.trim();
    const priceText = row.price.trim();
    if (name === "" && priceText === "") return;
    const price = parseNumber(priceText, /[$,\s]/g);
    if (name === "") errors.addOns[i] = "Name this add-on.";
    else if (name.length > MAX_ADD_ON_NAME)
      errors.addOns[i] = "Use a shorter name.";
    else if (price === null || price > MAX_DOLLARS)
      errors.addOns[i] = "Enter its price in dollars.";
    else addOns.push({ name, price });
  });
  if (addOns.length > MAX_ADD_ONS)
    errors.addOns[MAX_ADD_ONS] = `Up to ${MAX_ADD_ONS} add-ons.`;

  // Whether a loan is needed depends on the total, so work it out before checking the loan.
  const draft = totalsFor(
    salePrice,
    docFee,
    addOns,
    taxPercent ?? 0,
    titleFees,
  );
  if (downPayment > draft.outTheDoor && !errors.fields.salePrice)
    errors.fields.downPayment =
      "The down payment is more than the out-the-door price.";
  const borrowing = draft.outTheDoor - downPayment > 0;

  const months = Number(input.months.trim());
  const aprText = input.apr.trim();
  const apr = aprText === "" ? null : parseNumber(aprText, /[%\s]/g);
  if (borrowing) {
    if (!Number.isInteger(months) || months < 1 || months > MAX_MONTHS)
      errors.fields.months = `Enter the loan length in months, 1 to ${MAX_MONTHS}.`;
    if (apr === null || apr > MAX_APR)
      errors.fields.apr = `Enter the APR from the quote, 0 to ${MAX_APR}%.`;
  }

  if (
    Object.keys(errors.fields).length > 0 ||
    Object.keys(errors.addOns).length > 0
  )
    return { ok: false, errors };
  return {
    ok: true,
    quote: {
      salePrice,
      docFee,
      addOns,
      taxPercent: taxPercent!,
      titleFees,
      downPayment,
      months: borrowing ? months : 0,
      apr: borrowing ? apr! : 0,
      date: today,
    },
  };
}

/** Adds up a quote: tax on the price, doc fee and add-ons; then title fees; then the loan. */
export function quoteTotals(quote: Quote): QuoteTotals {
  const base = totalsFor(
    quote.salePrice,
    quote.docFee,
    quote.addOns,
    quote.taxPercent,
    quote.titleFees,
  );
  const borrowed = cents(Math.max(0, base.outTheDoor - quote.downPayment));
  const monthly =
    borrowed > 0 ? cents(monthlyPayment(borrowed, quote.apr, quote.months)) : 0;
  const payments = cents(monthly * quote.months);
  return {
    ...base,
    borrowed,
    monthly,
    totalInterest: borrowed > 0 ? cents(payments - borrowed) : 0,
    totalPaid: cents(quote.downPayment + (borrowed > 0 ? payments : 0)),
  };
}

function totalsFor(
  salePrice: number,
  docFee: number,
  addOns: AddOn[],
  taxPercent: number,
  titleFees: number,
): Pick<QuoteTotals, "taxable" | "addOnTotal" | "tax" | "outTheDoor"> {
  const addOnTotal = cents(addOns.reduce((sum, addOn) => sum + addOn.price, 0));
  const taxable = cents(salePrice + docFee + addOnTotal);
  const tax = cents((taxable * taxPercent) / 100);
  return {
    taxable,
    addOnTotal,
    tax,
    outTheDoor: cents(taxable + tax + titleFees),
  };
}

/**
 * The warning Compare shows when the car with the lowest listed price isn't the cheapest out
 * the door: "The 2018 Toyota Camry looks $500 cheaper online, but costs $1,269 more out the
 * door than the 2020 Toyota Camry." Null when there's no such surprise, or too few quotes.
 */
export function cheaperOnlineWarning(
  cars: { listing: Listing; quote: Quote | undefined }[],
): string | null {
  const quoted = cars.filter(
    (car): car is { listing: Listing; quote: Quote } => car.quote !== undefined,
  );
  if (quoted.length < 2) return null;
  const withTotals = quoted.map((car) => ({
    ...car,
    outTheDoor: quoteTotals(car.quote).outTheDoor,
  }));
  const cheapestOnline = [...withTotals].sort(
    (a, b) => a.listing.price - b.listing.price,
  )[0];
  const cheapestOutTheDoor = [...withTotals].sort(
    (a, b) => a.outTheDoor - b.outTheDoor,
  )[0];
  if (
    cheapestOnline === cheapestOutTheDoor ||
    cheapestOnline.outTheDoor <= cheapestOutTheDoor.outTheDoor
  )
    return null;
  const onlineGap =
    cheapestOutTheDoor.listing.price - cheapestOnline.listing.price;
  const realGap = Math.round(
    cheapestOnline.outTheDoor - cheapestOutTheDoor.outTheDoor,
  );
  const looks =
    onlineGap > 0
      ? `looks ${formatPrice(onlineGap)} cheaper online`
      : "is listed at the same price";
  return `The ${cheapestOnline.listing.title} ${looks}, but costs ${formatPrice(realGap)} more out the door than the ${cheapestOutTheDoor.listing.title}.`;
}

/** A well-formed saved quote, so edited storage can't break a card. */
export function isQuote(value: unknown): value is Quote {
  if (typeof value !== "object" || value === null) return false;
  const v = value as Record<string, unknown>;
  const numbers = [
    "salePrice",
    "docFee",
    "taxPercent",
    "titleFees",
    "downPayment",
    "months",
    "apr",
  ];
  return (
    numbers.every(
      (key) =>
        typeof v[key] === "number" &&
        Number.isFinite(v[key]) &&
        (v[key] as number) >= 0,
    ) &&
    Array.isArray(v.addOns) &&
    v.addOns.length <= MAX_ADD_ONS &&
    v.addOns.every(
      (addOn: unknown) =>
        typeof addOn === "object" &&
        addOn !== null &&
        typeof (addOn as AddOn).name === "string" &&
        typeof (addOn as AddOn).price === "number",
    ) &&
    typeof v.date === "string" &&
    /^\d{4}-\d{2}-\d{2}$/.test(v.date)
  );
}

function parseNumber(text: string, strip: RegExp): number | null {
  const cleaned = text.replace(strip, "");
  return /^\d+(\.\d+)?$/.test(cleaned) ? Number(cleaned) : null;
}

function cents(amount: number): number {
  return Math.round(amount * 100) / 100;
}

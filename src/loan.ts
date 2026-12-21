/**
 * The average APR on a used-car loan in the US: Experian, State of the Automotive Finance
 * Market, Q2 2026. The calculator starts here; the user can type their own rate.
 */
export const AVERAGE_USED_APR = 11.19;
export const AVERAGE_APR_SOURCE = "Experian, Q2 2026 average for used cars";

/** The loan lengths the calculator offers, in months. */
export const LOAN_MONTHS = [36, 48, 60, 72];
export const DEFAULT_LOAN_MONTHS = 60;
const MAX_APR = 40;
const MAX_PRICE = 1_000_000;

/** The calculator's boxes, as typed. */
export interface LoanInput {
  price: string;
  downPayment: string;
  months: string;
  apr: string;
}

export interface LoanResult {
  /** What's borrowed: the price minus the down payment. */
  borrowed: number;
  monthly: number;
  totalInterest: number;
  /** Down payment plus every monthly payment. */
  totalPaid: number;
  downPayment: number;
  months: number;
  aprPercent: number;
}

/** A car's payment calculator and "What if I sell it early?" boxes, as typed, saved with the car. */
export interface LoanPlan extends LoanInput {
  /** Years until selling, from "What if I sell it early?". */
  sellYears: string;
  /** What the user thinks the car will sell for then; blank until typed. */
  salePrice: string;
}

const LOAN_PLAN_KEYS = [
  "price",
  "downPayment",
  "months",
  "apr",
  "sellYears",
  "salePrice",
] as const;

/** A well-formed saved loan plan, so edited storage can't break the Costs tab. */
export function isLoanPlan(value: unknown): value is LoanPlan {
  if (typeof value !== "object" || value === null) return false;
  const v = value as Record<string, unknown>;
  return LOAN_PLAN_KEYS.every(
    (key) => typeof v[key] === "string" && (v[key] as string).length <= 40,
  );
}

export type LoanErrors = Partial<Record<keyof LoanInput, string>>;

/**
 * The fixed monthly payment on a car loan, by the standard amortization formula:
 * payment = borrowed × r ÷ (1 − (1 + r)^−months), where r is the APR ÷ 12. A 0% loan is just
 * the amount split evenly. Works in exact cents, rounded at the end.
 */
export function monthlyPayment(
  borrowed: number,
  aprPercent: number,
  months: number,
): number {
  if (borrowed <= 0) return 0;
  const r = aprPercent / 100 / 12;
  return r === 0
    ? borrowed / months
    : (borrowed * r) / (1 - (1 + r) ** -months);
}

/** Checks what the user typed and works out the loan, or says what's wrong with each box. */
export function calculateLoan(
  input: LoanInput,
): { ok: true; result: LoanResult } | { ok: false; errors: LoanErrors } {
  const errors: LoanErrors = {};
  const price = parseDollars(input.price);
  if (price === null || price <= 0 || price > MAX_PRICE)
    errors.price = "Enter a price in dollars, like 15,000.";

  const down =
    input.downPayment.trim() === "" ? 0 : parseDollars(input.downPayment);
  if (down === null || down < 0)
    errors.downPayment = "Enter a down payment in dollars, or leave it blank.";
  else if (price !== null && down >= price)
    errors.downPayment = "The down payment should be less than the price.";

  const months = Number(input.months);
  if (!LOAN_MONTHS.includes(months)) errors.months = "Choose a loan length.";

  const apr = parsePercent(input.apr);
  if (apr === null || apr < 0 || apr > MAX_APR)
    errors.apr = `Enter a rate between 0 and ${MAX_APR}%, like ${AVERAGE_USED_APR}.`;

  if (Object.keys(errors).length > 0) return { ok: false, errors };
  const borrowed = price! - down!;
  const monthly = roundCents(monthlyPayment(borrowed, apr!, months));
  const totalPaid = roundCents(down! + monthly * months);
  return {
    ok: true,
    result: {
      borrowed,
      monthly,
      totalInterest: roundCents(monthly * months - borrowed),
      totalPaid,
      downPayment: down!,
      months,
      aprPercent: apr!,
    },
  };
}

/** What selling the car partway through the loan would mean. */
export interface EarlySale {
  /** Payments made by then (the loan may already be paid off). */
  paymentsMade: number;
  /** What's still owed on the loan, which the sale has to pay off first. */
  loanLeft: number;
  /** The down payment plus the payments made. */
  paidSoFar: number;
  /** The sale price minus the loan left: kept if positive, paid out of pocket if negative. */
  leftOver: number;
}

/**
 * Selling after some months: the loan balance then, by the standard formula
 * balance = borrowed × (1 + r)^k − payment × ((1 + r)^k − 1) ÷ r after k payments,
 * and what the sale leaves after paying it off.
 */
export function sellEarly(
  loan: LoanResult,
  monthsHeld: number,
  salePrice: number,
): EarlySale {
  const paymentsMade = Math.min(monthsHeld, loan.months);
  const r = loan.aprPercent / 100 / 12;
  const owed =
    r === 0
      ? loan.borrowed - loan.monthly * paymentsMade
      : loan.borrowed * (1 + r) ** paymentsMade -
        (loan.monthly * ((1 + r) ** paymentsMade - 1)) / r;
  // The last payment is rounded to the cent, so a paid-off loan can show a few cents either way.
  const loanLeft =
    paymentsMade === loan.months ? 0 : Math.max(0, roundCents(owed));
  return {
    paymentsMade,
    loanLeft,
    paidSoFar: roundCents(loan.downPayment + loan.monthly * paymentsMade),
    leftOver: roundCents(salePrice - loanLeft),
  };
}

function parseDollars(text: string): number | null {
  const cleaned = text.replace(/[$,\s]/g, "");
  return /^\d+(\.\d{1,2})?$/.test(cleaned) ? Number(cleaned) : null;
}

function parsePercent(text: string): number | null {
  const cleaned = text.replace(/[%\s]/g, "");
  return /^\d+(\.\d+)?$/.test(cleaned) ? Number(cleaned) : null;
}

function roundCents(amount: number): number {
  return Math.round(amount * 100) / 100;
}

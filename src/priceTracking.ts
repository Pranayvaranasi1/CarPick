import { formatPrice } from "./format";
import type { Listing, PricePoint } from "./listing";

/** How far the price has moved since the car was first saved. */
export interface PriceChange {
  /** New price minus first price: negative is a drop. */
  amount: number;
  /** When the first price was recorded, if known. */
  since?: string;
}

/**
 * A copy of the listing at a new price and target. A changed price is added to the
 * history with today's date; same-day changes replace each other so a typo fix
 * doesn't leave a fake price drop behind.
 */
export function withPriceUpdate(
  listing: Listing,
  newPrice: number,
  targetPrice: number | undefined,
  today: string,
): Listing {
  const history: PricePoint[] = [...listing.priceHistory];
  if (newPrice !== listing.price) {
    const last = history[history.length - 1];
    if (history.length > 1 && last.date === today) history.pop();
    history.push({ price: newPrice, date: today });
    // Changing a price back to the one before it leaves two equal prices in a row.
    const previous = history[history.length - 2];
    if (previous?.price === newPrice) history.pop();
  }
  return listing.with({ price: newPrice, targetPrice, priceHistory: history });
}

/** The change from the first recorded price, or null if the price has never changed. */
export function priceChange(listing: Listing): PriceChange | null {
  const first = listing.priceHistory[0];
  if (first === undefined || first.price === listing.price) return null;
  return { amount: listing.price - first.price, since: first.date };
}

/** True when the user set a target and the current price is under it. */
export function isBelowTarget(listing: Listing): boolean {
  return (
    listing.targetPrice !== undefined && listing.price < listing.targetPrice
  );
}

const shortDate = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
});

/** "2026-10-18" → "Oct 18". */
export function formatShortDate(date: string): string {
  const [year, month, day] = date.split("-").map(Number);
  return shortDate.format(new Date(year, month - 1, day));
}

/** What a price alert shows after checking the car's dealer listing. */
export type DealerPrice =
  /** Marked down to the alert price or lower: was (the saved price) → now. */
  | { kind: "drop"; was: number; now: number; checkedAt: string }
  /** Still for sale, but not down to the alert price yet. */
  | { kind: "same"; now: number; checkedAt: string }
  /** CarPick couldn't get the price: the listing is gone, or there's no VIN to look it up. */
  | { kind: "unavailable"; checkedAt: string };

/**
 * The car's alert status from its last dealer price check, or null when it has no alert or
 * hasn't been checked. A drop means the dealer's price is at or under the alert price: down
 * by at least the amount the user picked.
 */
export function dealerPrice(listing: Listing): DealerPrice | null {
  const check = listing.priceCheck;
  if (listing.targetPrice === undefined || check === undefined) return null;
  if (check.price === null)
    return { kind: "unavailable", checkedAt: check.checkedAt };
  return check.price <= listing.targetPrice
    ? {
        kind: "drop",
        was: listing.price,
        now: check.price,
        checkedAt: check.checkedAt,
      }
    : { kind: "same", now: check.price, checkedAt: check.checkedAt };
}

const timeOfDay = new Intl.DateTimeFormat("en-US", {
  hour: "numeric",
  minute: "2-digit",
});

/** "today at 2:14 PM", "yesterday at 9:05 AM" or "Dec 1 at 6:30 PM". */
export function formatCheckedAt(iso: string, now: Date = new Date()): string {
  const when = new Date(iso);
  const day = (date: Date) =>
    `${date.getFullYear()}-${date.getMonth()}-${date.getDate()}`;
  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);
  const time = timeOfDay.format(when);
  if (day(when) === day(now)) return `today at ${time}`;
  if (day(when) === day(yesterday)) return `yesterday at ${time}`;
  return `${shortDate.format(when)} at ${time}`;
}

/** The price alert buttons in Edit car. */
export type AlertChoice = "off" | "500" | "1000" | "custom";
export const ALERT_DROPS = { "500": 500, "1000": 1000 } as const;

/** Which button an alert saved at this target shows, against the saved price. */
export function alertChoiceFor(
  price: number,
  target: number | undefined,
): AlertChoice {
  if (target === undefined) return "off";
  if (target === price - ALERT_DROPS["500"]) return "500";
  if (target === price - ALERT_DROPS["1000"]) return "1000";
  return "custom";
}

/**
 * The exact price an alert goes off at: the price minus the drop picked, or the custom price
 * typed. Saved as that number, so it stays put when the dealer's price changes. An error when
 * there's no price to work from, or the alert would already be met.
 */
export function alertTarget(
  choice: AlertChoice,
  price: number | null,
  custom: number | null,
): { target: number | undefined } | { error: string } {
  if (choice === "off") return { target: undefined };
  if (price === null) return { error: "Enter the current price first." };
  if (choice === "custom") {
    if (custom === null) return { error: "Enter the price to alert at." };
    if (custom >= price)
      return { error: "Make the alert price lower than the current price." };
    return { target: custom };
  }
  const target = price - ALERT_DROPS[choice];
  return target > 0
    ? { target }
    : { error: "The price is too low for that drop." };
}

/**
 * Under the alert buttons in Edit car: the price the alert goes off at. Without dealer listings
 * (the hosted site until its backend exists) it can only compare the price saved here.
 */
export function alertTriggerText(target: number, dealerData: boolean): string {
  return dealerData
    ? `Alerts when the dealer lists it at ${formatPrice(target)} or less. That price stays the same when the dealer's price changes.`
    : `Alerts when the price saved here is ${formatPrice(target)} or less. Update it when the dealer lowers the price.`;
}

/** When CarPick last checked this car's dealer listing, and what it found. */
export function alertCheckedText(
  listing: Listing,
  vin: string | undefined,
  /** Why CarPick can't check dealer listings ("Live dealer listings are coming soon."), if so. */
  checksMissing: string | undefined,
  now: Date = new Date(),
): string {
  if (checksMissing !== undefined)
    return `${checksMissing} Until then, the alert compares the price saved here.`;
  const check = listing.priceCheck;
  if (!vin)
    return "CarPick checks the dealer listing when you open it, but this car has no VIN yet. Run the VIN check in Details to link its listing.";
  if (!check)
    return "Not checked yet. CarPick checks the dealer listing when you open it.";
  const when = formatCheckedAt(check.checkedAt, now);
  return check.price === null
    ? `Last checked ${when}: price unavailable. CarPick checks again when you open it.`
    : `Last checked ${when}: the dealer listed it at ${formatPrice(check.price)}. CarPick checks again when you open it.`;
}

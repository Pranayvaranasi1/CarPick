/** What every dealer feature says where CarPick has no dealer-data backend to ask. */
export const DEALER_DATA_COMING_SOON = "Live dealer listings are coming soon.";

/**
 * Reads VITE_DEALER_DATA: "off" builds a site without dealer listings (the hosted site until
 * its backend exists), so it never asks /api/* and never saves a failed check over real data.
 * Anything else, or leaving it out, keeps them on, as `npm run dev` has them.
 */
export function dealerDataEnabled(
  env: Record<string, string | undefined>,
): boolean {
  return env.VITE_DEALER_DATA?.trim().toLowerCase() !== "off";
}

/** Where dealer listings come from: auto.dev (the default) or Visor. */
export type DealerProvider = "autodev" | "visor";

/** Reads VITE_DEALER_PROVIDER: "visor" asks Visor; anything else, or leaving it out, auto.dev. */
export function dealerProvider(
  env: Record<string, string | undefined>,
): DealerProvider {
  return env.VITE_DEALER_PROVIDER?.trim().toLowerCase() === "visor"
    ? "visor"
    : "autodev";
}

/**
 * Said under Visor's search results: its terms ask that prices read as dealers' asking prices,
 * and that people using CarPick don't copy the listings out.
 */
export const VISOR_RESULTS_NOTE =
  "Listings from Visor. Prices are dealers' asking prices: confirm with the dealer. Please don't copy or republish these listings.";

/** How long a price alert's check counts as fresh with Visor, where every check is billed. */
export const VISOR_CHECK_HOURS = 24;

/** True when a price alert's last check is recent enough to skip on opening CarPick. */
export function checkedRecently(
  checkedAt: string | undefined,
  now: Date,
  hours = VISOR_CHECK_HOURS,
): boolean {
  if (checkedAt === undefined) return false;
  const at = Date.parse(checkedAt);
  return !Number.isNaN(at) && now.getTime() - at < hours * 3_600_000;
}

/**
 * "as of Dec 3" for a saved dealer price older than a day, since Visor's terms ask that a price
 * not refreshed within 24 hours shows its date. Empty when it's from today or has no date.
 */
export function priceAsOf(date: string | undefined, today: string): string {
  if (date === undefined || date >= today) return "";
  const [year, month, day] = date.split("-").map(Number);
  const when = new Date(year, month - 1, day);
  if (Number.isNaN(when.getTime())) return "";
  const sameYear = date.slice(0, 4) === today.slice(0, 4);
  return `as of ${when.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    ...(sameYear ? {} : { year: "numeric" }),
  })}`;
}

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

/** What the extras built on auto.dev say where the listings come from Cardog instead. */
export const MARKET_DATA_COMING_SOON =
  "Live market comparisons are coming soon.";

/** Where Find cars' listings come from. */
export type DealerProvider = "autodev" | "cardog";

/**
 * Reads VITE_DEALER_PROVIDER: "cardog" asks Cardog for Find cars' listings (on a free plan, so
 * nothing else asks it: no market scores, price checks, photos or chart). Anything else, or
 * leaving it out, keeps auto.dev for everything.
 */
export function dealerProvider(
  env: Record<string, string | undefined>,
): DealerProvider {
  return env.VITE_DEALER_PROVIDER?.trim().toLowerCase() === "cardog"
    ? "cardog"
    : "autodev";
}

/**
 * Why the dealer extras (market scores, price checks, photos for cars added by hand, the price
 * vs miles chart, saved searches) are off, or undefined when they run: only with auto.dev.
 */
export function dealerExtrasMissing(
  env: Record<string, string | undefined>,
): string | undefined {
  if (!dealerDataEnabled(env)) return DEALER_DATA_COMING_SOON;
  return dealerProvider(env) === "cardog" ? MARKET_DATA_COMING_SOON : undefined;
}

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

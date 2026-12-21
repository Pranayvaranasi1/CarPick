import type { CarSpecs } from "./carSpecs";
import type { SafetyFacts } from "./carSafety";
import { formatPrice } from "./format";
import type { Listing } from "./listing";

/** A saved car with whatever CarPick knows about it; null where the data isn't in yet. */
export interface UpgradeCar {
  listing: Listing;
  specs: CarSpecs[] | null;
  safety: SafetyFacts | null;
}

/** One difference between the two cars: an improvement (green) or something worse. */
export interface UpgradeItem {
  /** "2 years newer", "25,000 fewer miles". */
  label: string;
  /** A smaller line under it, like "about $210 a year less on fuel". */
  detail?: string;
  better: boolean;
}

export interface Upgrade {
  cheaper: Listing;
  pricier: Listing;
  /** How much more the pricier car costs; 0 when they cost the same. */
  priceGap: number;
  /** How many years newer the pricier car is; negative when it's older. */
  yearsNewer: number;
  /** How many fewer miles the pricier car has; negative when it has more. */
  fewerMiles: number;
  /** Fuel and safety differences (MPG, stars, recalls): improvements first, then trade-offs. */
  items: UpgradeItem[];
  /** Small print, like "$1,500 per year newer" and "12¢ per mile less on the odometer". */
  rates: string[];
}

/**
 * What paying more gets you: the price gap, how much newer the pricier car is and how many
 * fewer miles it has, then fuel economy, safety stars and recalls as improvements or
 * trade-offs. Differences only count when there's data for both cars and they actually differ.
 */
export function upgradeComparison(a: UpgradeCar, b: UpgradeCar): Upgrade {
  const [cheaper, pricier] =
    a.listing.price <= b.listing.price ? [a, b] : [b, a];
  const priceGap = pricier.listing.price - cheaper.listing.price;
  const items: UpgradeItem[] = [];

  const years = pricier.listing.year - cheaper.listing.year;

  const miles = cheaper.listing.mileage - pricier.listing.mileage;

  const mpgA = middle(cheaper.specs, (s) => s.combinedMpg);
  const mpgB = middle(pricier.specs, (s) => s.combinedMpg);
  // A car saved without a version has a range of MPG (a Camry's runs up to the 52 mpg hybrid),
  // so only call one better when the ranges don't overlap; otherwise it's a guess.
  if (
    mpgA !== null &&
    mpgB !== null &&
    Math.round(mpgB - mpgA) !== 0 &&
    !rangesOverlap(cheaper.specs!, pricier.specs!, (s) => s.combinedMpg)
  ) {
    const gap = Math.round(mpgB - mpgA);
    const fuelA = middle(cheaper.specs, (s) => s.annualFuelCost)!;
    const fuelB = middle(pricier.specs, (s) => s.annualFuelCost)!;
    const fuelGap = Math.round(Math.abs(fuelB - fuelA) / 10) * 10;
    items.push({
      label: `${Math.abs(gap)} mpg ${gap > 0 ? "better" : "worse"}`,
      detail:
        fuelGap > 0
          ? `About ${formatPrice(fuelGap)} a year ${fuelB < fuelA ? "less" : "more"} on fuel`
          : undefined,
      better: gap > 0,
    });
  }

  const starsA = cheaper.safety?.stars;
  const starsB = pricier.safety?.stars;
  if (starsA && starsB) {
    const gap = (starsB.low + starsB.high - starsA.low - starsA.high) / 2;
    if (gap !== 0)
      items.push({
        label: `${Math.abs(gap)} ${gap > 0 ? "more" : "fewer"} ${Math.abs(gap) === 1 ? "safety star" : "safety stars"}`,
        detail: "NHTSA overall crash-test rating",
        better: gap > 0,
      });
  }

  if (cheaper.safety && pricier.safety) {
    const gap = pricier.safety.recalls.length - cheaper.safety.recalls.length;
    if (gap !== 0)
      items.push({
        label: `${Math.abs(gap)} ${gap < 0 ? "fewer" : "more"} ${Math.abs(gap) === 1 ? "recall" : "recalls"}`,
        detail: "For that model year, from NHTSA",
        better: gap < 0,
      });
  }

  items.sort((x, y) => Number(y.better) - Number(x.better));

  const rates: string[] = [];
  if (priceGap > 0 && years > 0)
    rates.push(`${formatPrice(Math.round(priceGap / years))} per year newer`);
  if (priceGap > 0 && miles > 0) {
    const cents = (priceGap / miles) * 100;
    rates.push(
      cents < 100
        ? `${Math.round(cents)}¢ per mile less on the odometer`
        : `${formatPrice(Math.round(cents) / 100)} per mile less on the odometer`,
    );
  }

  return {
    cheaper: cheaper.listing,
    pricier: pricier.listing,
    priceGap,
    yearsNewer: years,
    fewerMiles: miles,
    items,
    rates,
  };
}

/** True when two cars' versions share some value, e.g. one runs 25–52 mpg and the other 28. */
function rangesOverlap(
  a: CarSpecs[],
  b: CarSpecs[],
  pick: (s: CarSpecs) => number,
): boolean {
  const aValues = a.map(pick);
  const bValues = b.map(pick);
  return (
    Math.min(...aValues) <= Math.max(...bValues) &&
    Math.min(...bValues) <= Math.max(...aValues)
  );
}

/** The middle of a spec across a car's versions, or null when its specs aren't known. */
function middle(
  specs: CarSpecs[] | null,
  pick: (s: CarSpecs) => number,
): number | null {
  if (specs === null || specs.length === 0) return null;
  const values = specs.map(pick);
  return (Math.min(...values) + Math.max(...values)) / 2;
}

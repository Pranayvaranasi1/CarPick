import type { Listing } from "./listing";
import { formatMileage, formatPrice } from "./format";
import type { Weights } from "./score";

export interface ComparisonCell {
  text: string;
  isBest: boolean;
  /** How far this car is from the best in its row, like "+$2,000"; absent for the best. */
  behind?: string;
  /** A short extra line, like "Varies by version". */
  note?: string;
  /** Items the cell can expand to show, like each recall. */
  list?: string[];
}

export interface ComparisonRow {
  label: string;
  cells: ComparisonCell[];
}

interface RowSpec {
  label: string;
  value: (listing: Listing) => number;
  better: "lower" | "higher";
  format: (value: number) => string;
  /** The gap to the best value, e.g. "+$2,000" or "2 years older". */
  formatGap: (gap: number) => string;
}

const ROWS: RowSpec[] = [
  {
    label: "Price",
    value: (listing) => listing.price,
    better: "lower",
    format: formatPrice,
    formatGap: (gap) => `+${formatPrice(gap)}`,
  },
  {
    label: "Mileage",
    value: (listing) => listing.mileage,
    better: "lower",
    format: formatMileage,
    formatGap: (gap) => `+${formatMileage(gap)}`,
  },
  {
    label: "Year",
    value: (listing) => listing.year,
    better: "higher",
    format: String,
    formatGap: (gap) => `${plural(gap, "year")} older`,
  },
];

/**
 * Builds one row per compared attribute, with one cell per listing in the order given.
 * Every cell that ties for the best value in its row is marked best.
 */
export function compareListings(listings: Listing[]): ComparisonRow[] {
  return ROWS.map((row) => {
    const values = listings.map(row.value);
    const best =
      row.better === "lower" ? Math.min(...values) : Math.max(...values);
    return {
      label: row.label,
      cells: values.map((value) =>
        value === best
          ? { text: row.format(value), isBest: true }
          : {
              text: row.format(value),
              isBest: false,
              behind: row.formatGap(Math.abs(value - best)),
            },
      ),
    };
  });
}

interface Difference {
  weight: keyof Weights;
  /** What the car ahead does better, e.g. "$2,000 cheaper". */
  describe: (gap: number) => string;
  /** The verb that goes before it in a sentence: "is $2,000 cheaper", "has 9,000 fewer miles". */
  verb: "is" | "has";
  /** Positive when the winner is ahead on this factor. */
  lead: (winner: Listing, rival: Listing) => number;
}

const DIFFERENCES: Difference[] = [
  {
    weight: "price",
    describe: (gap) => `${formatPrice(gap)} cheaper`,
    verb: "is",
    lead: (winner, rival) => rival.price - winner.price,
  },
  {
    weight: "mileage",
    describe: (gap) => formatMileage(gap).replace("miles", "fewer miles"),
    verb: "has",
    lead: (winner, rival) => rival.mileage - winner.mileage,
  },
  {
    weight: "year",
    describe: (gap) => `${plural(gap, "year")} newer`,
    verb: "is",
    lead: (winner, rival) => winner.year - rival.year,
  },
];

const FACTOR_NAMES: Record<keyof Weights, string> = {
  price: "Price",
  mileage: "Mileage",
  year: "Year",
};

/**
 * Says in plain words why the top car beat the runner-up: where it's ahead, where the
 * runner-up is ahead, and which slider counts most. Only factors whose slider is above 0
 * are mentioned, since the others didn't affect the score.
 */
export function explainWin(
  winner: Listing,
  rival: Listing,
  weights: Weights,
): string {
  const counted = DIFFERENCES.filter((d) => weights[d.weight] > 0);
  const ahead = counted
    .filter((d) => d.lead(winner, rival) > 0)
    .map((d) => d.describe(d.lead(winner, rival)));
  const behind = counted
    .filter((d) => d.lead(winner, rival) < 0)
    .map((d) => `${d.verb} ${d.describe(-d.lead(winner, rival))}`);

  const rivalName = shortName(rival, winner);
  const sentences = [
    ahead.length > 0
      ? `Beats the ${rivalName}: ${joinWords(ahead)}.`
      : `Beats the ${rivalName} on the factors you care about.`,
  ];
  if (behind.length > 0)
    sentences.push(`The ${rivalName} ${joinWords(behind)}.`);
  const heaviest = counted.reduce((a, b) =>
    weights[b.weight] > weights[a.weight] ? b : a,
  );
  const isTop = counted.filter(
    (d) => weights[d.weight] === weights[heaviest.weight],
  );
  sentences.push(
    isTop.length === 1
      ? `${FACTOR_NAMES[heaviest.weight]} counts most for you.`
      : `${joinWords(isTop.map((d) => FACTOR_NAMES[d.weight]))} count equally for you.`,
  );
  return sentences.join(" ");
}

/** The shortest name that tells a car apart from the one it's compared with. */
function shortName(car: Listing, other: Listing): string {
  if (car.model !== other.model) return car.model;
  if (car.year !== other.year) return `${car.year} ${car.model}`;
  return `${formatPrice(car.price)} ${car.model}`;
}

function joinWords(words: string[]): string {
  if (words.length <= 1) return words.join("");
  return `${words.slice(0, -1).join(", ")} and ${words[words.length - 1]}`;
}

function plural(count: number, word: string): string {
  return `${count} ${count === 1 ? word : `${word}s`}`;
}

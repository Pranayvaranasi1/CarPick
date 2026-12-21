import { formatPrice } from "./format";

/** The answers to the "Help me choose" quiz. */
export interface QuizAnswers {
  /** The price range the user wants, or null for any price. */
  budget: Budget | null;
  /** Under 5,000, 5,000–12,000, or over 12,000 miles a year. */
  yearlyMiles: "low" | "medium" | "high";
  roads: "city" | "highway" | "both";
  /** Snow or rough roads, which call for all- or four-wheel drive. */
  snow: boolean;
  priority: "price" | "running" | "newest";
}

/** A price range in dollars; a missing end means no limit on that side. */
export interface Budget {
  min?: number;
  max?: number;
}

/** "$10,000–$20,000", "up to $10,000" or "$50,000 and up". */
export function describeBudget(budget: Budget): string {
  const { min, max } = budget;
  if (min !== undefined && max !== undefined)
    return `${formatPrice(min)}–${formatPrice(max)}`;
  if (max !== undefined) return `up to ${formatPrice(max)}`;
  if (min !== undefined) return `${formatPrice(min)} and up`;
  return "any price";
}

/**
 * Checks the From and To boxes of "Enter my own range". Either can be blank, but not both;
 * each must be a positive number of dollars, and From can't be above To.
 */
export function parseBudgetRange(
  fromText: string,
  toText: string,
): { budget: Budget } | { error: string } {
  const parse = (text: string): number | undefined | null => {
    const cleaned = text.replace(/[$,\s]/g, "");
    if (cleaned === "") return undefined;
    return /^\d+(\.\d+)?$/.test(cleaned) && Number(cleaned) > 0
      ? Number(cleaned)
      : null;
  };
  const min = parse(fromText);
  const max = parse(toText);
  if (min === null || max === null)
    return { error: "Type amounts in dollars, like 12,000." };
  if (min === undefined && max === undefined)
    return { error: "Type at least one amount, From or To." };
  if (min !== undefined && max !== undefined && min > max)
    return { error: "From should be lower than To." };
  return { budget: { min, max } };
}

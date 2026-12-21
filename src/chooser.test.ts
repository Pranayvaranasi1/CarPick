import { describe, expect, it } from "vitest";
import { describeBudget, parseBudgetRange } from "./chooser";

describe("parseBudgetRange", () => {
  it("reads a range typed the way people type prices", () => {
    expect(parseBudgetRange("$12,000", "18000")).toEqual({
      budget: { min: 12000, max: 18000 },
    });
    expect(parseBudgetRange("", "9,500")).toEqual({
      budget: { min: undefined, max: 9500 },
    });
  });

  it("rejects an empty, backwards or non-number range", () => {
    expect(parseBudgetRange("", " ")).toEqual({
      error: "Type at least one amount, From or To.",
    });
    expect(parseBudgetRange("20,000", "10,000")).toEqual({
      error: "From should be lower than To.",
    });
    expect(parseBudgetRange("cheap", "")).toEqual({
      error: "Type amounts in dollars, like 12,000.",
    });
  });
});

describe("describeBudget", () => {
  it("names each kind of range", () => {
    expect(describeBudget({ min: 10000, max: 20000 })).toBe("$10,000–$20,000");
    expect(describeBudget({ max: 10000 })).toBe("up to $10,000");
    expect(describeBudget({ min: 50000 })).toBe("$50,000 and up");
  });
});

import { describe, expect, it } from "vitest";
import { dealerDataEnabled } from "./dealerData";

describe("Dealer data switch", () => {
  it("is on unless VITE_DEALER_DATA says off, so npm run dev keeps dealer listings", () => {
    expect(dealerDataEnabled({})).toBe(true);
    expect(dealerDataEnabled({ VITE_DEALER_DATA: "" })).toBe(true);
    expect(dealerDataEnabled({ VITE_DEALER_DATA: "on" })).toBe(true);
  });

  it("is off for a build made with VITE_DEALER_DATA=off, however it's typed", () => {
    expect(dealerDataEnabled({ VITE_DEALER_DATA: "off" })).toBe(false);
    expect(dealerDataEnabled({ VITE_DEALER_DATA: " OFF " })).toBe(false);
  });
});

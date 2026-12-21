import { describe, expect, it } from "vitest";
import {
  checkedRecently,
  dealerDataEnabled,
  dealerProvider,
  priceAsOf,
} from "./dealerData";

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

describe("Dealer data from Visor", () => {
  it("uses Visor only when VITE_DEALER_PROVIDER says visor", () => {
    expect(dealerProvider({})).toBe("autodev");
    expect(dealerProvider({ VITE_DEALER_PROVIDER: "cardog" })).toBe("autodev");
    expect(dealerProvider({ VITE_DEALER_PROVIDER: " Visor " })).toBe("visor");
  });

  it("skips a price alert checked within the last day", () => {
    const now = new Date("2026-12-21T12:00:00Z");
    expect(checkedRecently(undefined, now)).toBe(false);
    expect(checkedRecently("2026-12-21T01:00:00Z", now)).toBe(true);
    expect(checkedRecently("2026-12-20T11:59:00Z", now)).toBe(false);
    expect(checkedRecently("not a date", now)).toBe(false);
  });

  it("dates a saved dealer price once it's over a day old", () => {
    expect(priceAsOf("2026-12-21", "2026-12-21")).toBe("");
    expect(priceAsOf(undefined, "2026-12-21")).toBe("");
    expect(priceAsOf("2026-12-03", "2026-12-21")).toBe("as of Dec 3");
    expect(priceAsOf("2025-11-30", "2026-12-21")).toBe("as of Nov 30, 2025");
  });
});

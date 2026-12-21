import { describe, expect, it } from "vitest";
import {
  DEALER_DATA_COMING_SOON,
  MARKET_DATA_COMING_SOON,
  dealerDataEnabled,
  dealerExtrasMissing,
  dealerProvider,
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

describe("Listings provider switch", () => {
  it("keeps auto.dev unless VITE_DEALER_PROVIDER says cardog", () => {
    expect(dealerProvider({})).toBe("autodev");
    expect(dealerProvider({ VITE_DEALER_PROVIDER: "autodev" })).toBe("autodev");
    expect(dealerProvider({ VITE_DEALER_PROVIDER: " Cardog " })).toBe("cardog");
  });

  it("runs the extras only with auto.dev, and says why when they're off", () => {
    expect(dealerExtrasMissing({})).toBeUndefined();
    expect(dealerExtrasMissing({ VITE_DEALER_PROVIDER: "cardog" })).toBe(
      MARKET_DATA_COMING_SOON,
    );
    // A site without the backend keeps its own message, whichever provider is named.
    expect(
      dealerExtrasMissing({
        VITE_DEALER_DATA: "off",
        VITE_DEALER_PROVIDER: "cardog",
      }),
    ).toBe(DEALER_DATA_COMING_SOON);
  });
});

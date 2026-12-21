import { describe, expect, it } from "vitest";
import { DEALER_DATA_COMING_SOON } from "./dealerData";
import { Listing } from "./listing";
import {
  alertCheckedText,
  alertChoiceFor,
  alertTarget,
  alertTriggerText,
  dealerPrice,
  formatCheckedAt,
  formatShortDate,
  isBelowTarget,
  priceChange,
  withPriceUpdate,
} from "./priceTracking";

function civicAt(price: number, target?: number): Listing {
  return new Listing(
    "a",
    "Honda",
    "Civic",
    2018,
    price,
    62000,
    undefined,
    target,
    [{ price, date: "2026-10-12" }],
  );
}

describe("price tracking", () => {
  it("records a price drop and flags it once under the target", () => {
    const saved = civicAt(15000, 14000);
    expect(isBelowTarget(saved)).toBe(false);

    const dropped = withPriceUpdate(saved, 13500, 14000, "2026-10-18");
    expect(dropped.price).toBe(13500);
    expect(dropped.priceHistory).toEqual([
      { price: 15000, date: "2026-10-12" },
      { price: 13500, date: "2026-10-18" },
    ]);
    expect(priceChange(dropped)).toEqual({
      amount: -1500,
      since: "2026-10-12",
    });
    expect(isBelowTarget(dropped)).toBe(true);
  });

  it("doesn't count a price equal to the target as below it", () => {
    expect(isBelowTarget(civicAt(14000, 14000))).toBe(false);
  });

  it("never flags a car without a target", () => {
    expect(isBelowTarget(civicAt(100))).toBe(false);
  });

  it("shows no change until the price moves", () => {
    expect(priceChange(civicAt(15000))).toBeNull();
    const targetOnly = withPriceUpdate(
      civicAt(15000),
      15000,
      12000,
      "2026-10-18",
    );
    expect(targetOnly.priceHistory).toHaveLength(1);
    expect(targetOnly.targetPrice).toBe(12000);
  });

  it("replaces a same-day change instead of stacking typo fixes", () => {
    const typo = withPriceUpdate(civicAt(15000), 1350, undefined, "2026-10-18");
    const fixed = withPriceUpdate(typo, 13500, undefined, "2026-10-18");
    expect(fixed.priceHistory.map((point) => point.price)).toEqual([
      15000, 13500,
    ]);
  });

  it("drops the change when the price goes back the same day", () => {
    const changed = withPriceUpdate(
      civicAt(15000),
      13500,
      undefined,
      "2026-10-18",
    );
    const undone = withPriceUpdate(changed, 15000, undefined, "2026-10-18");
    expect(undone.priceHistory.map((point) => point.price)).toEqual([15000]);
    expect(priceChange(undone)).toBeNull();
  });

  it("formats dates the way the card shows them", () => {
    expect(formatShortDate("2026-10-18")).toBe("Oct 18");
  });
});

describe("price alerts from the dealer listing", () => {
  // Saved at $52,202 with an alert for a $1,000 drop, so the alert price is $51,202.
  const bmw = new Listing(
    "bmw",
    "BMW",
    "430i",
    2026,
    52202,
    3630,
    undefined,
    51202,
  );
  const checked = (price: number | null) =>
    bmw.with({ priceCheck: { price, checkedAt: "2026-12-03T14:14:00" } });

  it("shows a drop, with the old and new price, when it's down by at least the amount picked", () => {
    expect(dealerPrice(checked(49900))).toEqual({
      kind: "drop",
      was: 52202,
      now: 49900,
      checkedAt: "2026-12-03T14:14:00",
    });
    // Exactly $1,000 less is "at least" the amount picked.
    expect(dealerPrice(checked(51202))?.kind).toBe("drop");
  });

  it("isn't a drop when the dealer took off less than the amount picked", () => {
    expect(dealerPrice(checked(51500))).toEqual({
      kind: "same",
      now: 51500,
      checkedAt: "2026-12-03T14:14:00",
    });
  });

  it("says the price is unavailable when CarPick couldn't get it", () => {
    expect(dealerPrice(checked(null))).toEqual({
      kind: "unavailable",
      checkedAt: "2026-12-03T14:14:00",
    });
  });

  it("has nothing to show without an alert, or before the first check", () => {
    expect(dealerPrice(bmw)).toBeNull();
    expect(
      dealerPrice(checked(49900).with({ targetPrice: undefined })),
    ).toBeNull();
  });

  it("says when it was last checked", () => {
    const now = new Date(2026, 11, 3, 18, 0);
    expect(formatCheckedAt("2026-12-03T14:14:00", now)).toBe(
      "today at 2:14 PM",
    );
    expect(formatCheckedAt("2026-12-02T09:05:00", now)).toBe(
      "yesterday at 9:05 AM",
    );
    expect(formatCheckedAt("2026-12-01T18:30:00", now)).toBe(
      "Dec 1 at 6:30 PM",
    );
  });
});

describe("the price alert in Edit car", () => {
  it("works out the exact alert price for each button", () => {
    expect(alertTarget("off", 52202, null)).toEqual({ target: undefined });
    expect(alertTarget("500", 52202, null)).toEqual({ target: 51702 });
    expect(alertTarget("1000", 52202, null)).toEqual({ target: 51202 });
    expect(alertTarget("custom", 52202, 49000)).toEqual({ target: 49000 });
  });

  it("won't save an alert that can't work", () => {
    expect(alertTarget("custom", 52202, null)).toEqual({
      error: "Enter the price to alert at.",
    });
    expect(alertTarget("custom", 52202, 53000)).toEqual({
      error: "Make the alert price lower than the current price.",
    });
    expect(alertTarget("500", null, null)).toEqual({
      error: "Enter the current price first.",
    });
  });

  it("shows the button a saved alert was set with", () => {
    expect(alertChoiceFor(52202, undefined)).toBe("off");
    expect(alertChoiceFor(52202, 51702)).toBe("500");
    expect(alertChoiceFor(52202, 51202)).toBe("1000");
    expect(alertChoiceFor(52202, 49000)).toBe("custom");
  });
});

describe("price alert wording in Edit car", () => {
  const vin = "2HGFC2F56KH512345";
  const checked = civicAt(15000, 14000).with({
    priceCheck: { price: 14800, checkedAt: "2026-12-21T09:05:00" },
  });
  const now = new Date("2026-12-21T12:00:00");

  // Regression: the hosted site has no dealer listings, yet Edit car said the alert watches
  // the dealer's price and asked for a VIN to link the listing.
  it("says the alert compares the saved price on a site without dealer listings", () => {
    expect(alertTriggerText(14000, false)).toBe(
      "Alerts when the price saved here is $14,000 or less. Update it when the dealer lowers the price.",
    );
    const status = alertCheckedText(checked, vin, DEALER_DATA_COMING_SOON, now);
    expect(status).toBe(
      "Live dealer listings are coming soon. Until then, the alert compares the price saved here.",
    );
    expect(
      alertCheckedText(
        civicAt(15000, 14000),
        undefined,
        DEALER_DATA_COMING_SOON,
      ),
    ).toBe(status);
  });

  it("describes the dealer check when dealer listings work", () => {
    expect(alertTriggerText(14000, true)).toContain(
      "Alerts when the dealer lists it at $14,000 or less.",
    );
    expect(
      alertCheckedText(civicAt(15000, 14000), undefined, undefined),
    ).toContain("this car has no VIN yet");
    expect(alertCheckedText(civicAt(15000, 14000), vin, undefined)).toBe(
      "Not checked yet. CarPick checks the dealer listing when you open it.",
    );
    expect(alertCheckedText(checked, vin, undefined, now)).toBe(
      "Last checked today at 9:05 AM: the dealer listed it at $14,800. CarPick checks again when you open it.",
    );
  });
});

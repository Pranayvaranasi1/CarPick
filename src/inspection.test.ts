import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  cheaperBeforeRepairsNote,
  isInspection,
  parseInspection,
  repairTotals,
  totalAfterRepairs,
  type Inspection,
} from "./inspection";
import { Listing } from "./listing";
import { loadListings, saveListings } from "./listingStore";
import type { Quote } from "./quote";

const civic = new Listing("a", "Honda", "Civic", 2019, 15_000, 60_000);
const corolla = new Listing("b", "Toyota", "Corolla", 2020, 16_500, 45_000);

/** The Civic after the mechanic: $1,600 that can't wait, and tires that can. */
const civicInspection: Inspection = {
  notes: "Pads at 3 mm, timing belt overdue",
  repairs: [
    { name: "Brake pads", cost: 400, urgent: true },
    { name: "Timing belt", cost: 1200, urgent: true },
    { name: "Tires", cost: 600, urgent: false },
  ],
  date: "2026-12-10",
};

describe("repairs after the inspection", () => {
  it("adds only the urgent repairs to what the car costs", () => {
    const inspected = civic.with({ inspection: civicInspection });
    expect(repairTotals(inspected.inspection)).toEqual({
      urgent: 1600,
      urgentCount: 2,
      later: 600,
    });
    expect(totalAfterRepairs(inspected)).toEqual({
      base: 15_000,
      fromQuote: false,
      urgent: 1600,
      total: 16_600,
    });
  });

  it("says when the cheaper car costs more once its urgent repairs are done", () => {
    const inspected = civic.with({ inspection: civicInspection });
    expect(totalAfterRepairs(corolla).total).toBe(16_500);
    expect(cheaperBeforeRepairsNote([inspected, corolla])).toBe(
      "The 2019 Honda Civic costs $1,500 less up front, but $100 more after urgent repairs than the 2020 Toyota Corolla.",
    );
    // Without the inspection, the Civic is simply cheaper: no note.
    expect(cheaperBeforeRepairsNote([civic, corolla])).toBeNull();
  });

  it("starts from the dealer's out-the-door price when there's a quote", () => {
    const quote: Quote = {
      salePrice: 15_000,
      docFee: 500,
      addOns: [],
      taxPercent: 0,
      titleFees: 100,
      downPayment: 0,
      months: 0,
      apr: 0,
      date: "2026-12-10",
    };
    const quoted = civic.with({ quote, inspection: civicInspection });
    expect(totalAfterRepairs(quoted)).toMatchObject({
      base: 15_600,
      fromQuote: true,
      total: 17_200,
    });
  });

  it("checks what's typed, and skips blank repair rows", () => {
    const today = "2026-12-10";
    expect(
      parseInspection(
        {
          notes: "  Leaky valve cover ",
          repairs: [
            { name: "Valve cover gasket", cost: "$350", urgent: true },
            { name: "", cost: "", urgent: false },
          ],
        },
        today,
      ),
    ).toEqual({
      ok: true,
      inspection: {
        notes: "Leaky valve cover",
        repairs: [{ name: "Valve cover gasket", cost: 350, urgent: true }],
        date: today,
      },
    });
    const bad = parseInspection(
      {
        notes: "",
        repairs: [
          { name: "", cost: "200", urgent: false },
          { name: "Brakes", cost: "a lot", urgent: true },
          { name: "Struts", cost: "-50", urgent: false },
        ],
      },
      today,
    );
    expect(bad).toEqual({
      ok: false,
      errors: {
        repairs: {
          0: "Say what the repair is.",
          1: "Enter the estimate in dollars, like 450.",
          2: "Enter the estimate in dollars, like 450.",
        },
      },
    });
    // Nothing typed at all saves nothing.
    expect(
      parseInspection(
        { notes: " ", repairs: [{ name: "", cost: "", urgent: true }] },
        today,
      ),
    ).toEqual({ ok: true, inspection: null });
  });

  it("rejects a broken saved inspection", () => {
    expect(isInspection(civicInspection)).toBe(true);
    expect(isInspection({ ...civicInspection, repairs: "lots" })).toBe(false);
    expect(
      isInspection({
        ...civicInspection,
        repairs: [{ name: "Brakes", cost: -1, urgent: true }],
      }),
    ).toBe(false);
  });
});

describe("saving an inspection", () => {
  const items = new Map<string, string>();
  beforeEach(() => {
    items.clear();
    vi.stubGlobal("localStorage", {
      getItem: (key: string) => items.get(key) ?? null,
      setItem: (key: string, value: string) => void items.set(key, value),
    });
  });
  afterEach(() => vi.unstubAllGlobals());

  it("survives a refresh with the car", () => {
    saveListings([civic.with({ inspection: civicInspection }), corolla]);
    const [loadedCivic, loadedCorolla] = loadListings();
    expect(loadedCivic.inspection).toEqual(civicInspection);
    expect(loadedCorolla.inspection).toBeUndefined();
  });
});

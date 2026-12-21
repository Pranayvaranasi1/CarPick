import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Listing } from "./listing";
import { loadListings, saveListings } from "./listingStore";
import {
  cheaperOnlineWarning,
  isQuote,
  parseQuote,
  quoteTotals,
  type QuoteInput,
} from "./quote";

const TODAY = "2026-11-27";

/** Finish line: Camry A is listed $500 lower but has more fees and add-ons. */
const quoteA: QuoteInput = {
  salePrice: "17,000",
  docFee: "799",
  addOns: [
    { name: "Paint protection", price: "895" },
    { name: "Nitrogen tires", price: "199" },
  ],
  taxPercent: "6.25",
  titleFees: "250",
  downPayment: "3,000",
  months: "60",
  apr: "7.9",
};
const quoteB: QuoteInput = {
  ...quoteA,
  salePrice: "17,500",
  docFee: "199",
  addOns: [],
};

function parsed(input: QuoteInput) {
  const result = parseQuote(input, TODAY);
  if (!result.ok) throw new Error(JSON.stringify(result.errors));
  return result.quote;
}

describe("quoteTotals", () => {
  it("adds up price, fees, add-ons, tax and title, then the loan (checked in Python)", () => {
    expect(quoteTotals(parsed(quoteA))).toEqual({
      taxable: 18893,
      addOnTotal: 1094,
      tax: 1180.81,
      outTheDoor: 20323.81,
      borrowed: 17323.81,
      monthly: 350.44,
      totalInterest: 3702.59,
      totalPaid: 24026.4,
    });
    expect(quoteTotals(parsed(quoteB))).toMatchObject({
      outTheDoor: 19055.19,
      monthly: 324.77,
      totalPaid: 22486.2,
    });
  });

  it("needs no loan when paying the whole price up front", () => {
    const cash = parsed({
      ...quoteB,
      downPayment: "19,055.19",
      months: "",
      apr: "",
    });
    expect(quoteTotals(cash)).toMatchObject({
      borrowed: 0,
      monthly: 0,
      totalPaid: 19055.19,
    });
  });
});

describe("parseQuote", () => {
  it("skips blank add-on rows and treats blank fees as none", () => {
    const quote = parsed({
      ...quoteB,
      docFee: "",
      titleFees: "",
      addOns: [{ name: "", price: "" }],
    });
    expect(quote.addOns).toEqual([]);
    expect(quoteTotals(quote).outTheDoor).toBe(18593.75);
  });

  it("says what's wrong with each box instead of guessing", () => {
    expect(
      parseQuote(
        {
          ...quoteA,
          salePrice: "",
          taxPercent: "60",
          apr: "",
          addOns: [{ name: "", price: "300" }],
        },
        TODAY,
      ),
    ).toEqual({
      ok: false,
      errors: {
        fields: {
          salePrice: "Enter the dealer's price, like 17,000.",
          taxPercent: "Enter a tax rate between 0 and 15%, like 6.25.",
        },
        addOns: { 0: "Name this add-on." },
      },
    });
  });
});

describe("parseQuote loan checks", () => {
  it("asks for the APR and loan length when money is borrowed", () => {
    const result = parseQuote({ ...quoteA, apr: "", months: "0" }, TODAY);
    expect(!result.ok && result.errors.fields).toEqual({
      months: "Enter the loan length in months, 1 to 96.",
      apr: "Enter the APR from the quote, 0 to 40%.",
    });
  });
});

describe("cheaperOnlineWarning", () => {
  const camryA = new Listing("a", "Toyota", "Camry", 2018, 17000, 45000);
  const camryB = new Listing("b", "Toyota", "Camry", 2018, 17500, 40000);

  it("warns when the car that looks cheaper online costs more out the door", () => {
    expect(
      cheaperOnlineWarning([
        { listing: camryA, quote: parsed(quoteA) },
        { listing: camryB, quote: parsed(quoteB) },
      ]),
    ).toBe(
      "The 2018 Toyota Camry looks $500 cheaper online, but costs $1,269 more out the door than the 2018 Toyota Camry.",
    );
  });

  it("says nothing when the cheaper car online is also cheaper out the door, or a quote is missing", () => {
    expect(
      cheaperOnlineWarning([
        { listing: camryA, quote: parsed(quoteB) },
        { listing: camryB, quote: parsed(quoteA) },
      ]),
    ).toBeNull();
    expect(
      cheaperOnlineWarning([
        { listing: camryA, quote: parsed(quoteA) },
        { listing: camryB, quote: undefined },
      ]),
    ).toBeNull();
  });
});

/** A minimal in-memory stand-in for the browser's localStorage. */
function fakeStorage(): Storage {
  const items = new Map<string, string>();
  return {
    get length() {
      return items.size;
    },
    clear: () => items.clear(),
    getItem: (key) => items.get(key) ?? null,
    key: (index) => [...items.keys()][index] ?? null,
    removeItem: (key) => void items.delete(key),
    setItem: (key, value) => void items.set(key, value),
  };
}

describe("quotes in storage", () => {
  beforeEach(() => vi.stubGlobal("localStorage", fakeStorage()));
  afterEach(() => vi.unstubAllGlobals());

  it("keeps each car's own quote after a reload", () => {
    const a = new Listing("a", "Toyota", "Camry", 2018, 17000, 45000);
    const b = new Listing("b", "Toyota", "Camry", 2018, 17500, 40000);
    saveListings([
      a.with({ quote: parsed(quoteA) }),
      b.with({ quote: parsed(quoteB) }),
    ]);
    const [loadedA, loadedB] = loadListings();
    expect(quoteTotals(loadedA.quote!).outTheDoor).toBe(20323.81);
    expect(quoteTotals(loadedB.quote!).outTheDoor).toBe(19055.19);
    expect(isQuote({ salePrice: "17000" })).toBe(false);
  });
});

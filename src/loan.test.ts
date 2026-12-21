import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Listing } from "./listing";
import { loadListings, saveListings } from "./listingStore";
import {
  AVERAGE_USED_APR,
  calculateLoan,
  isLoanPlan,
  monthlyPayment,
  sellEarly,
  type LoanPlan,
  type LoanResult,
} from "./loan";

describe("monthlyPayment", () => {
  it("matches the standard loan formula", () => {
    // $12,000 over 60 months at 7%: the textbook answer is $237.61.
    expect(monthlyPayment(12000, 7, 60)).toBeCloseTo(237.61, 2);
    // $20,000 over 72 months at the 11.19% used-car average.
    expect(monthlyPayment(20000, AVERAGE_USED_APR, 72)).toBeCloseTo(382.63, 2);
  });

  it("splits a 0% loan evenly", () => {
    expect(monthlyPayment(12000, 0, 48)).toBe(250);
  });

  it("is nothing when nothing is borrowed", () => {
    expect(monthlyPayment(0, 7, 60)).toBe(0);
  });
});

describe("calculateLoan", () => {
  it("works out the payment, interest and total from what the user typed", () => {
    expect(
      calculateLoan({
        price: "$15,000",
        downPayment: "3,000",
        months: "60",
        apr: "7%",
      }),
    ).toEqual({
      ok: true,
      result: {
        borrowed: 12000,
        monthly: 237.61,
        totalInterest: 2256.6,
        totalPaid: 17256.6,
        downPayment: 3000,
        months: 60,
        aprPercent: 7,
      },
    });
  });

  it("treats a blank down payment as none", () => {
    const loan = calculateLoan({
      price: "12000",
      downPayment: "",
      months: "60",
      apr: "7",
    });
    expect(loan.ok && loan.result.borrowed).toBe(12000);
  });

  it("says what's wrong with each box instead of guessing", () => {
    expect(
      calculateLoan({
        price: "cheap",
        downPayment: "-5",
        months: "61",
        apr: "99",
      }),
    ).toEqual({
      ok: false,
      errors: {
        price: "Enter a price in dollars, like 15,000.",
        downPayment: "Enter a down payment in dollars, or leave it blank.",
        months: "Choose a loan length.",
        apr: "Enter a rate between 0 and 40%, like 11.19.",
      },
    });
  });

  it("rejects a down payment as big as the price", () => {
    const loan = calculateLoan({
      price: "10,000",
      downPayment: "10,000",
      months: "36",
      apr: "8",
    });
    expect(!loan.ok && loan.errors.downPayment).toBe(
      "The down payment should be less than the price.",
    );
  });
});

describe("sellEarly", () => {
  /** Example: an $18,000 Camry, $3,000 down, 60 months at 7%. */
  function camryLoan(downPayment = "3,000"): LoanResult {
    const loan = calculateLoan({
      price: "18,000",
      downPayment,
      months: "60",
      apr: "7",
    });
    if (!loan.ok) throw new Error("bad test loan");
    return loan.result;
  }

  it("keeps money when the car sells for more than the loan left after 2 years", () => {
    const loan = camryLoan();
    const sale = sellEarly(loan, 24, 13000);
    // Step through the loan one payment at a time: add a month's interest, take off a payment.
    let balance = loan.borrowed;
    for (let month = 0; month < 24; month++)
      balance = balance * (1 + 0.07 / 12) - loan.monthly;
    expect(sale.paymentsMade).toBe(24);
    expect(sale.loanLeft).toBeCloseTo(balance, 1);
    expect(sale.loanLeft).toBeCloseTo(9619.3, 0);
    expect(sale.paidSoFar).toBeCloseTo(3000 + 24 * 297.02, 2);
    expect(sale.leftOver).toBeCloseTo(13000 - sale.loanLeft, 2);
  });

  it("says what you'd pay out of pocket when you owe more than the car sells for", () => {
    const sale = sellEarly(camryLoan("0"), 12, 12000);
    expect(sale.loanLeft).toBeGreaterThan(12000);
    expect(sale.leftOver).toBeLessThan(0);
  });

  it("owes nothing once the loan is paid off", () => {
    const sale = sellEarly(camryLoan(), 72, 9000);
    expect(sale.paymentsMade).toBe(60);
    expect(sale.loanLeft).toBe(0);
    expect(sale.leftOver).toBe(9000);
  });

  it("handles a 0% loan", () => {
    const loan = calculateLoan({
      price: "12,000",
      downPayment: "",
      months: "48",
      apr: "0",
    });
    if (!loan.ok) throw new Error("bad test loan");
    expect(sellEarly(loan.result, 24, 8000).loanLeft).toBe(6000);
  });
});

describe("loan plans in storage", () => {
  const items = new Map<string, string>();
  beforeEach(() =>
    vi.stubGlobal("localStorage", {
      getItem: (key: string) => items.get(key) ?? null,
      setItem: (key: string, value: string) => void items.set(key, value),
    }),
  );
  afterEach(() => vi.unstubAllGlobals());

  it("keeps each car's own loan, resale price and selling year after a refresh", () => {
    const camryPlan: LoanPlan = {
      price: "18,000",
      downPayment: "3,000",
      months: "60",
      apr: "7",
      sellYears: "2",
      salePrice: "13,000",
    };
    const civicPlan: LoanPlan = {
      price: "20,000",
      downPayment: "",
      months: "72",
      apr: "9.5",
      sellYears: "4",
      salePrice: "11,500",
    };
    saveListings([
      new Listing("camry", "Toyota", "Camry", 2019, 18000, 35000).with({
        loanPlan: camryPlan,
      }),
      new Listing("civic", "Honda", "Civic", 2020, 20000, 30000).with({
        loanPlan: civicPlan,
      }),
    ]);
    const [camry, civic] = loadListings();
    expect(camry.loanPlan).toEqual(camryPlan);
    expect(civic.loanPlan).toEqual(civicPlan);
  });

  it("drops a damaged plan rather than breaking the Costs tab", () => {
    expect(isLoanPlan({ price: 18000 })).toBe(false);
    expect(isLoanPlan(null)).toBe(false);
  });
});

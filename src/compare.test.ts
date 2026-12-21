import { describe, expect, it } from "vitest";
import { compareListings, type ComparisonRow } from "./compare";
import { Listing } from "./listing";

const cheapOld = new Listing("a", "Honda", "Civic", 2015, 12000, 90000);
const pricyNew = new Listing("b", "Toyota", "Corolla", 2019, 15000, 40000);

function row(rows: ComparisonRow[], label: string): ComparisonRow {
  return rows.find((r) => r.label === label)!;
}

function bestFlags(rows: ComparisonRow[], label: string): boolean[] {
  return row(rows, label).cells.map((cell) => cell.isBest);
}

describe("compareListings", () => {
  it("highlights the lower price", () => {
    const rows = compareListings([cheapOld, pricyNew]);
    expect(row(rows, "Price").cells.map((c) => c.text)).toEqual([
      "$12,000",
      "$15,000",
    ]);
    expect(bestFlags(rows, "Price")).toEqual([true, false]);
  });

  it("highlights the fewest miles and the newest year", () => {
    const rows = compareListings([cheapOld, pricyNew]);
    expect(bestFlags(rows, "Mileage")).toEqual([false, true]);
    expect(bestFlags(rows, "Year")).toEqual([false, true]);
  });

  it("highlights every car that ties for best", () => {
    const samePrice = new Listing("c", "Mazda", "3", 2017, 12000, 70000);
    const rows = compareListings([cheapOld, pricyNew, samePrice]);
    expect(bestFlags(rows, "Price")).toEqual([true, false, true]);
  });

  it("shows rows in price, mileage, year order", () => {
    expect(compareListings([cheapOld, pricyNew]).map((r) => r.label)).toEqual([
      "Price",
      "Mileage",
      "Year",
    ]);
  });
});

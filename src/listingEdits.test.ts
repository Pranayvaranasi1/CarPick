import { describe, expect, it } from "vitest";
import { Listing } from "./listing";
import { restoreListing, withoutListing } from "./listingEdits";

const civic = new Listing("a", "Honda", "Civic", 2018, 14500, 62000);
const camry = new Listing("b", "Toyota", "Camry", 2016, 12000, 88000);
const cx5 = new Listing("c", "Mazda", "CX-5", 2020, 19900, 35000);

describe("withoutListing", () => {
  it("removes only the chosen car", () => {
    expect(withoutListing([civic, camry, cx5], "b")).toEqual([civic, cx5]);
  });

  it("leaves the list alone if the car is already gone", () => {
    expect(withoutListing([civic], "missing")).toEqual([civic]);
  });
});

describe("restoreListing", () => {
  it("puts an undone car back in its original spot", () => {
    const afterRemove = withoutListing([civic, camry, cx5], "b");
    expect(restoreListing(afterRemove, camry, 1)).toEqual([civic, camry, cx5]);
  });

  it("adds it at the end if the list has since gotten shorter", () => {
    expect(restoreListing([civic], cx5, 5)).toEqual([civic, cx5]);
  });

  it("never adds the same car twice", () => {
    expect(restoreListing([civic, camry], camry, 0)).toEqual([civic, camry]);
  });
});

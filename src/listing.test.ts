import { describe, expect, it } from "vitest";
import {
  Listing,
  SEARCH_ZIP_ERROR,
  type ListingFormInput,
  zipErrorFixed,
} from "./listing";

const validInput: ListingFormInput = {
  make: "Honda",
  model: "Civic",
  year: "2018",
  price: "$14,500",
  mileage: "62,000",
  location: "47901",
};

describe("Listing.fromForm", () => {
  it("builds a listing from valid form text", () => {
    const result = Listing.fromForm(validInput, "test-id");
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.listing).toMatchObject({
      id: "test-id",
      make: "Honda",
      model: "Civic",
      year: 2018,
      price: 14500,
      mileage: 62000,
    });
    expect(result.listing.title).toBe("2018 Honda Civic");
  });

  it("sets the alert price from the drop picked in the dropdown", () => {
    const result = Listing.fromForm(
      { ...validInput, alertDrop: "1000" },
      "test-id",
      "2026-10-18",
    );
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    // $14,500 with "$1,000 below the price" alerts under $13,500.
    expect(result.listing.targetPrice).toBe(13500);
    expect(result.listing.priceHistory).toEqual([
      { price: 14500, date: "2026-10-18" },
    ]);
  });

  it("sets no alert when No alert is picked", () => {
    const result = Listing.fromForm({ ...validInput, alertDrop: "" });
    expect(result.ok).toBe(true);
    if (result.ok) expect(result.listing.targetPrice).toBeUndefined();
  });

  it("uses the price typed in the box when Custom amount is picked", () => {
    const result = Listing.fromForm({
      ...validInput,
      alertDrop: "custom",
      alertPrice: "$12,250",
    });
    expect(result.ok).toBe(true);
    if (result.ok) expect(result.listing.targetPrice).toBe(12250);
  });

  it("asks for a custom alert price that is filled in and below the price", () => {
    for (const alertPrice of ["", "cheap", "$14,500", "$20,000"]) {
      const result = Listing.fromForm({
        ...validInput,
        alertDrop: "custom",
        alertPrice,
      });
      expect(result.ok).toBe(false);
      if (!result.ok) expect(result.errors.alertPrice).toBeDefined();
    }
  });

  it("rejects a drop that isn't on the list or is more than the price", () => {
    for (const input of [
      { ...validInput, alertDrop: "750" },
      { ...validInput, price: "$400", alertDrop: "500" },
    ]) {
      const result = Listing.fromForm(input);
      expect(result.ok).toBe(false);
      if (!result.ok) expect(result.errors.alertDrop).toBeDefined();
    }
  });

  it("keeps an optional type, and rejects one that isn't on the list", () => {
    const suv = Listing.fromForm({ ...validInput, bodyType: "suv" });
    expect(suv.ok && suv.listing.bodyType).toBe("suv");
    const none = Listing.fromForm({ ...validInput, bodyType: "" });
    expect(none.ok && none.listing.bodyType).toBeUndefined();
    const bad = Listing.fromForm({ ...validInput, bodyType: "spaceship" });
    expect(!bad.ok && bad.errors.bodyType).toBe("Choose a type from the list.");
  });

  it("keeps an optional version for specs, and rejects one that isn't a version id", () => {
    const picked = Listing.fromForm({ ...validInput, specsId: "39566" });
    expect(picked.ok && picked.listing.specsId).toBe(39566);
    const notSure = Listing.fromForm({ ...validInput, specsId: "" });
    expect(notSure.ok && notSure.listing.specsId).toBeUndefined();
    const bad = Listing.fromForm({ ...validInput, specsId: "abc" });
    expect(!bad.ok && bad.errors.specsId).toBe(
      "Choose a version from the list.",
    );
  });

  it("requires a 5-digit ZIP code for where the car is for sale", () => {
    for (const [zip, message] of [
      ["", "Enter the ZIP code where the car is for sale."],
      ["Lafayette, IN", "Enter a 5-digit ZIP code, like 47901."],
      ["4790", "Enter a 5-digit ZIP code, like 47901."],
      ["479011", "Enter a 5-digit ZIP code, like 47901."],
    ]) {
      const result = Listing.fromForm({ ...validInput, location: zip });
      expect(result.ok).toBe(false);
      if (!result.ok) expect(result.errors.location).toBe(message);
    }
    expect(Listing.fromForm({ ...validInput, location: " 47901 " }).ok).toBe(
      true,
    );
  });

  it("rejects a blank model", () => {
    const result = Listing.fromForm({ ...validInput, model: "   " });
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.errors.model).toBeDefined();
  });

  it("rejects a negative price and a non-numeric mileage", () => {
    const result = Listing.fromForm({
      ...validInput,
      price: "-500",
      mileage: "lots",
    });
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(Object.keys(result.errors).sort()).toEqual(["mileage", "price"]);
  });

  it("rejects a year too far in the future", () => {
    const result = Listing.fromForm({
      ...validInput,
      year: String(new Date().getFullYear() + 2),
    });
    expect(result.ok).toBe(false);
  });

  it("rejects numbers in forms people don't type, like 1e5 or hex", () => {
    const result = Listing.fromForm({
      ...validInput,
      year: "0x7E2",
      mileage: "1e5",
    });
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(Object.keys(result.errors).sort()).toEqual(["mileage", "year"]);
  });

  it("gives each listing a different id", () => {
    const first = Listing.fromForm(validInput);
    const second = Listing.fromForm(validInput);
    expect(first.ok && second.ok).toBe(true);
    if (!first.ok || !second.ok) return;
    expect(first.listing.id).not.toBe(second.listing.id);
  });

  it("keeps an optional photo link", () => {
    const result = Listing.fromForm({
      ...validInput,
      photoUrl: "  https://images.example.com/civic.jpg ",
    });
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.listing.photoUrl).toBe(
      "https://images.example.com/civic.jpg",
    );
  });

  it("treats a blank photo link as no link", () => {
    const result = Listing.fromForm({ ...validInput, photoUrl: " " });
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.listing.photoUrl).toBeUndefined();
  });

  it("rejects photo links that aren't secure https addresses", () => {
    for (const bad of [
      "http://example.com/car.jpg",
      "javascript:alert(1)",
      "not a link",
    ]) {
      const result = Listing.fromForm({ ...validInput, photoUrl: bad });
      expect(result.ok).toBe(false);
      if (result.ok) return;
      expect(Object.keys(result.errors)).toEqual(["photoUrl"]);
    }
  });
});

describe("zipErrorFixed", () => {
  it("clears the search's ZIP message as soon as a valid ZIP is typed", () => {
    expect(zipErrorFixed(SEARCH_ZIP_ERROR, "47901")).toBe(true);
    expect(zipErrorFixed(SEARCH_ZIP_ERROR, " 08873 ")).toBe(true);
    expect(
      zipErrorFixed(`${SEARCH_ZIP_ERROR} Then save the search.`, "47901"),
    ).toBe(true);
  });

  it("keeps it while the ZIP is still incomplete", () => {
    expect(zipErrorFixed(SEARCH_ZIP_ERROR, "4790")).toBe(false);
    expect(zipErrorFixed(SEARCH_ZIP_ERROR, "")).toBe(false);
  });

  it("leaves other messages, like a failed search, alone", () => {
    expect(zipErrorFixed("Couldn't reach the dealer listings.", "47901")).toBe(
      false,
    );
    expect(zipErrorFixed("", "47901")).toBe(false);
  });
});

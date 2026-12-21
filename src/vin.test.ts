import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Listing } from "./listing";
import { loadListings, saveListings } from "./listingStore";
import { fillAnswers } from "./mustHaves";
import {
  checkDigit,
  checkVin,
  fitmentNote,
  normalizeVin,
  standardFeatures,
  vinError,
} from "./vin";

/** A 2019 Camry pattern with a correct check digit; NHTSA decodes it cleanly. */
const CAMRY_VIN = "4T1B11HK8KU123456";
/** NHTSA's real answer for that VIN, trimmed to the fields CarPick reads. */
const CAMRY_RESULT = {
  Make: "TOYOTA",
  Model: "Camry",
  ModelYear: "2019",
  Trim: "L/LE/SE/XLE",
  RearVisibilitySystem: "Standard",
  AdaptiveCruiseControl: "Standard",
  LaneKeepSystem: "Standard",
  BlindSpotMon: "",
};

function answering(results: object[]): typeof fetch {
  return (async () =>
    new Response(JSON.stringify({ Results: results }))) as typeof fetch;
}

describe("VIN shape", () => {
  it("cleans up a pasted VIN and catches ones that can't be real", () => {
    expect(normalizeVin(" 4t1b-11hk8ku 123456 ")).toBe(CAMRY_VIN);
    expect(vinError(CAMRY_VIN)).toBeNull();
    expect(vinError("4T1B11HK8KU")).toBe(
      "A VIN has 17 characters; this one has 11.",
    );
    expect(vinError("4T1B11HK8KUI23456")).toBe(
      "VINs never use the letters I, O or Q. Check for a 1 or a 0.",
    );
  });

  it("works out the check digit (the VIN's 9th character)", () => {
    expect(checkDigit(CAMRY_VIN)).toBe("8");
  });
});

describe("checkVin", () => {
  it("reads the model, trim and standard equipment NHTSA lists", async () => {
    const check = await checkVin(
      CAMRY_VIN,
      "2026-11-28",
      answering([CAMRY_RESULT]),
    );
    expect(check).toEqual({
      vin: CAMRY_VIN,
      title: "2019 Toyota Camry",
      trim: "L/LE/SE/XLE",
      equipment: {
        "backup-camera": "Standard",
        "adaptive-cruise": "Standard",
        "lane-keep": "Standard",
      },
      checkDigitWrong: false,
      date: "2026-11-28",
    });
  });

  it("settles AWD, third row and keyless from the VIN itself", async () => {
    // NHTSA's real fields for a 2019 BMW 430i xDrive (WBA4J3C57KBL07242).
    const bmw = await checkVin(
      "WBA4J3C57KBL07242",
      "2026-12-03",
      answering([
        {
          Make: "BMW",
          Model: "430i",
          ModelYear: "2019",
          DriveType: "AWD/All-Wheel Drive",
          SeatRows: "2",
          KeylessIgnition: "Standard",
          BlindSpotMon: "Optional",
        },
      ]),
    );
    expect(bmw.equipment).toEqual({
      awd: "Standard",
      "third-row": "Not Available",
      keyless: "Standard",
      "blind-spot": "Optional",
    });
    const odyssey = await checkVin(
      CAMRY_VIN,
      "2026-12-03",
      answering([{ Make: "HONDA", DriveType: "4x2", SeatRows: "3" }]),
    );
    expect(odyssey.equipment).toMatchObject({
      awd: "Not Available",
      "third-row": "Standard",
    });
  });

  it("says when NHTSA can't read the VIN", async () => {
    await expect(
      checkVin(CAMRY_VIN, "2026-11-28", answering([{ Make: "" }])),
    ).rejects.toThrow("NHTSA couldn't read this VIN");
  });

  it("flags a VIN whose check digit doesn't add up", async () => {
    const typo = "4T1B11HK9KU123456";
    const check = await checkVin(typo, "2026-11-28", answering([CAMRY_RESULT]));
    expect(check.checkDigitWrong).toBe(true);
  });
});

describe("standard equipment from the VIN", () => {
  it("fills in standard equipment as Has it with its source, never over the user's answers", async () => {
    const check = await checkVin(
      CAMRY_VIN,
      "2026-11-28",
      answering([{ ...CAMRY_RESULT, BlindSpotMon: "Optional" }]),
    );
    expect(standardFeatures(check)).toEqual([
      "backup-camera",
      "adaptive-cruise",
      "lane-keep",
    ]);
    const filled = fillAnswers(
      { features: { "lane-keep": "no" } },
      standardFeatures(check),
      "vin",
    );
    expect(filled.features).toEqual({
      "backup-camera": "yes",
      "adaptive-cruise": "yes",
      "lane-keep": "no",
    });
    expect(filled.featureSources).toEqual({
      "backup-camera": "vin",
      "adaptive-cruise": "vin",
    });
    expect(fitmentNote(check.equipment["blind-spot"]!)).toBe(
      "Optional on this model (NHTSA): ask if this car has the package that adds it",
    );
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

describe("VIN checks in storage", () => {
  beforeEach(() => vi.stubGlobal("localStorage", fakeStorage()));
  afterEach(() => vi.unstubAllGlobals());

  it("keeps a car's VIN check after a reload", async () => {
    const check = await checkVin(
      CAMRY_VIN,
      "2026-11-28",
      answering([CAMRY_RESULT]),
    );
    const camry = new Listing("c", "Toyota", "Camry", 2019, 18000, 40000);
    saveListings([camry.with({ vinCheck: check })]);
    expect(loadListings()[0].vinCheck).toEqual(check);
  });
});

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  feetAndInches,
  garageFit,
  loadGarage,
  parseCarSize,
  parseGarage,
  saveGarage,
} from "./garageFit";
import { Listing } from "./listing";
import { loadListings, saveListings } from "./listingStore";

/** Finish line: a 20 ft × 10 ft 6 in garage. */
const garage = { widthIn: 126, depthIn: 240 };
/** Maker's spec sheets: 2018 Camry and 2021 Tahoe, width without mirrors. */
const camry = { lengthIn: 192.1, widthIn: 72.4 };
const tahoe = { lengthIn: 210.7, widthIn: 81 };

describe("garageFit", () => {
  it("fits the Camry with about 4 ft to spare and doors that open part way", () => {
    const fit = garageFit(garage, camry);
    expect(fit.verdict).toBe("fits");
    expect(fit.lengthSpare).toBe(47.9);
    expect(fit.sideRoom).toBe(26.8);
    expect(fit.lengthText).toBe("Fits, 4 ft to spare");
    expect(fit.doorText).toBe(
      "26.8 in beside each door: the front doors open part way (about 30 in opens one fully)",
    );
    expect(fit.measure[0]).toContain("front door swings out");
  });

  it("calls the Tahoe tight: 2 ft 5 in to spare and 22.5 in beside the doors", () => {
    const fit = garageFit(garage, tahoe);
    expect(fit.verdict).toBe("tight");
    expect(fit.lengthText).toBe("Fits, 2 ft 5 in to spare");
    expect(fit.doorText).toBe(
      "Tight: 22.5 in beside each door, so you may have to squeeze out",
    );
  });

  it("says when a car is too long or too wide", () => {
    // 70 in wide leaves (70 − 81) ÷ 2 = −5.5 in a side: 11 in too wide.
    const fit = garageFit({ widthIn: 70, depthIn: 200 }, tahoe);
    expect(fit.verdict).toBe("no");
    expect(fit.lengthText).toBe("Too long by 11 in");
    expect(fit.doorText).toBe("Too wide by 11 in");
  });

  it("asks for no measuring when there's plenty of room", () => {
    expect(garageFit({ widthIn: 240, depthIn: 300 }, camry).measure).toEqual(
      [],
    );
  });
});

describe("parsing sizes", () => {
  it("reads a garage in feet and inches", () => {
    expect(
      parseGarage({ widthFt: "10", widthIn: "6", depthFt: "20", depthIn: "" }),
    ).toEqual({ garage: { widthIn: 126, depthIn: 240 } });
    expect(
      parseGarage({ widthFt: "10", widthIn: "14", depthFt: "2", depthIn: "" }),
    ).toEqual({
      errors: {
        width: "Enter feet, and inches under 12, like 20 ft 6 in.",
        depth: "That doesn't look like a garage depth; check the feet.",
      },
    });
  });

  it("reads a car's size in inches and rejects numbers that can't be a car", () => {
    expect(parseCarSize("192.1", '72.4"')).toEqual({ size: camry });
    expect(parseCarSize("16", "")).toEqual({
      errors: {
        length: "Enter the length in inches, like 192.1.",
        width: "Enter the width in inches, like 72.4.",
      },
    });
  });

  it("writes inches as feet and inches", () => {
    expect(feetAndInches(29.3)).toBe("2 ft 5 in");
    expect(feetAndInches(8)).toBe("8 in");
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

describe("garage and car sizes in storage", () => {
  beforeEach(() => vi.stubGlobal("localStorage", fakeStorage()));
  afterEach(() => vi.unstubAllGlobals());

  it("keeps the garage and each car's own size after a reload", () => {
    saveGarage(garage);
    const a = new Listing("a", "Toyota", "Camry", 2018, 17000, 45000);
    const b = new Listing("b", "Chevrolet", "Tahoe", 2021, 45000, 40000);
    saveListings([a.with({ size: camry }), b.with({ size: tahoe })]);
    const [loadedA, loadedB] = loadListings();
    expect(loadGarage()).toEqual(garage);
    expect(garageFit(loadGarage()!, loadedA.size!).verdict).toBe("fits");
    expect(garageFit(loadGarage()!, loadedB.size!).verdict).toBe("tight");
  });
});

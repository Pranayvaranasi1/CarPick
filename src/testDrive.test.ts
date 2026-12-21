import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Listing } from "./listing";
import { loadListings, saveListings } from "./listingStore";
import { isTestDrive, parseTestDrive, type TestDriveInput } from "./testDrive";

const blank: TestDriveInput = {
  decision: "",
  drove: "",
  comfort: "",
  visibility: "",
  concerns: "",
};

describe("parseTestDrive", () => {
  it("keeps the decision and trimmed notes, dated today", () => {
    expect(
      parseTestDrive(
        {
          decision: "more-info",
          drove: "  Smooth, quiet on the highway ",
          comfort: "Seats firm",
          visibility: "",
          concerns: "Check the brakes",
        },
        "2026-11-19",
      ),
    ).toEqual({
      ok: true,
      testDrive: {
        decision: "more-info",
        drove: "Smooth, quiet on the highway",
        comfort: "Seats firm",
        visibility: "",
        concerns: "Check the brakes",
        date: "2026-11-19",
      },
    });
  });

  it("saves notes without a decision, and nothing when the window is left empty", () => {
    const notesOnly = parseTestDrive({ ...blank, drove: "Fine" }, "2026-11-19");
    expect(notesOnly.ok && notesOnly.testDrive?.decision).toBeUndefined();
    expect(parseTestDrive(blank, "2026-11-19")).toEqual({
      ok: true,
      testDrive: undefined,
    });
  });

  it("rejects a made-up decision and a note that's too long", () => {
    expect(
      parseTestDrive(
        { ...blank, decision: "maybe", concerns: "x".repeat(1001) },
        "2026-11-19",
      ),
    ).toEqual({
      ok: false,
      errors: {
        decision: "Choose one of the three.",
        concerns: "Keep this under 1,000 characters.",
      },
    });
  });
});

describe("isTestDrive", () => {
  it("rejects damaged saved notes", () => {
    expect(isTestDrive({ decision: "pass", drove: 5, date: "today" })).toBe(
      false,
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

describe("test drive notes in storage", () => {
  beforeEach(() => vi.stubGlobal("localStorage", fakeStorage()));
  afterEach(() => vi.unstubAllGlobals());

  it("keeps each of two Camrys' own notes after a reload", () => {
    const camry18 = new Listing("c18", "Toyota", "Camry", 2018, 17000, 45000);
    const camry20 = new Listing("c20", "Toyota", "Camry", 2020, 20000, 20000);
    const notes18 = {
      decision: "pass" as const,
      drove: "Rough idle",
      comfort: "",
      visibility: "",
      concerns: "Check engine light",
      date: "2026-11-19",
    };
    const notes20 = {
      decision: "interested" as const,
      drove: "Smooth",
      comfort: "Comfy seats",
      visibility: "Great",
      concerns: "",
      date: "2026-11-19",
    };
    saveListings([
      camry18.with({ testDrive: notes18 }),
      camry20.with({ testDrive: notes20 }),
    ]);
    const [loaded18, loaded20] = loadListings();
    expect(loaded18.testDrive).toEqual(notes18);
    expect(loaded20.testDrive).toEqual(notes20);
  });
});

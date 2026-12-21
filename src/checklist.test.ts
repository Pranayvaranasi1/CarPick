import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  addItem,
  checklistOrDefault,
  isChecklist,
  progressText,
  removeItem,
  toggleItem,
} from "./checklist";
import { Listing } from "./listing";
import { loadListings, saveListings } from "./listingStore";

describe("checklist", () => {
  it("starts every car with the same 10 things, none checked", () => {
    const items = checklistOrDefault(undefined);
    expect(items).toHaveLength(10);
    expect(items[0]).toEqual({
      id: "tires",
      label: "Tires: tread depth and even wear",
      checked: false,
    });
    expect(progressText(items)).toBe("0 of 10 checked");
  });

  it("ticks, adds and removes items without changing the original list", () => {
    const start = checklistOrDefault(undefined);
    const ticked = toggleItem(start, "tires");
    expect(progressText(ticked)).toBe("1 of 10 checked");
    expect(progressText(start)).toBe("0 of 10 checked");

    const added = addItem(ticked, "  Check the trunk   for water ", "mine-1");
    expect("items" in added && added.items.at(-1)).toEqual({
      id: "mine-1",
      label: "Check the trunk for water",
      checked: false,
    });
    const items = "items" in added ? added.items : [];
    expect(progressText(items)).toBe("1 of 11 checked");
    expect(progressText(removeItem(items, "body"))).toBe("1 of 10 checked");
  });

  it("explains why an item can't be added", () => {
    const items = checklistOrDefault(undefined);
    expect(addItem(items, "   ", "x")).toEqual({
      error: "Type something to check first.",
    });
    expect(addItem(items, "lights and turn signals all work", "x")).toEqual({
      error: "That's already on the list.",
    });
    expect(addItem(items, "x".repeat(121), "x")).toEqual({
      error: "Keep it under 120 characters.",
    });
  });

  it("rejects a damaged saved checklist", () => {
    expect(isChecklist([{ id: "a", label: "", checked: true }])).toBe(false);
    expect(isChecklist("tires")).toBe(false);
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

describe("checklists in storage", () => {
  beforeEach(() => vi.stubGlobal("localStorage", fakeStorage()));
  afterEach(() => vi.unstubAllGlobals());

  it("keeps each Camry's own ticks and items after a reload", () => {
    const ticked = toggleItem(checklistOrDefault(undefined), "tires");
    const added = addItem(ticked, "Check the trunk for water", "mine-1");
    const camry18 = new Listing("c18", "Toyota", "Camry", 2018, 17000, 45000);
    const camry20 = new Listing("c20", "Toyota", "Camry", 2020, 20000, 20000);
    saveListings([
      camry18.with({ checklist: "items" in added ? added.items : [] }),
      camry20,
    ]);
    const [loaded18, loaded20] = loadListings();
    expect(progressText(checklistOrDefault(loaded18.checklist))).toBe(
      "1 of 11 checked",
    );
    expect(progressText(checklistOrDefault(loaded20.checklist))).toBe(
      "0 of 10 checked",
    );
  });
});

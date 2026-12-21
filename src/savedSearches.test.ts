import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  addSavedSearch,
  defaultSearchName,
  loadLastSearchZip,
  loadSavedSearches,
  markSeen,
  sameFilters,
  saveLastSearchZip,
  saveSavedSearches,
  type SearchFilters,
} from "./savedSearches";

const bmw: SearchFilters = {
  type: "coupe",
  make: "BMW",
  model: "430i",
  zip: "10001",
  radius: 100,
};

/** A stand-in for the browser's localStorage, since the tests run outside a browser. */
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

describe("saved searches", () => {
  it("saves a named search with its filters and the listings already seen", () => {
    const result = addSavedSearch(
      [],
      "  My 430i   hunt ",
      bmw,
      ["VIN1", "VIN2"],
      "s1",
    );
    expect(result).toEqual({
      searches: [
        { id: "s1", name: "My 430i hunt", ...bmw, seen: ["VIN1", "VIN2"] },
      ],
      saved: { id: "s1", name: "My 430i hunt", ...bmw, seen: ["VIN1", "VIN2"] },
    });
  });

  it("needs a name, and replaces a search saved under the same name", () => {
    expect(addSavedSearch([], " ", bmw, [], "s1")).toEqual({
      error: "Give the search a name.",
    });
    const first = addSavedSearch([], "430i", bmw, [], "s1");
    if ("error" in first) throw new Error(first.error);
    const again = addSavedSearch(
      first.searches,
      "430I",
      { ...bmw, radius: 50 },
      [],
      "s2",
    );
    if ("error" in again) throw new Error(again.error);
    expect(again.searches).toHaveLength(1);
    expect(again.saved).toMatchObject({ id: "s1", radius: 50 });
  });

  it("remembers listings as seen, so only newer ones are new next time", () => {
    const first = addSavedSearch([], "430i", bmw, ["VIN1"], "s1");
    if ("error" in first) throw new Error(first.error);
    const later = markSeen(first.saved, ["VIN1", "VIN2", "VIN3"]);
    expect(later.seen).toEqual(["VIN1", "VIN2", "VIN3"]);
    const seen = new Set(later.seen);
    expect(["VIN2", "VIN4"].filter((id) => !seen.has(id))).toEqual(["VIN4"]);
  });

  it("knows when a search looks for the same cars", () => {
    expect(sameFilters(bmw, { ...bmw })).toBe(true);
    expect(sameFilters(bmw, { ...bmw, zip: "47901" })).toBe(false);
  });

  it("suggests a name from the filters", () => {
    expect(defaultSearchName(bmw, "Coupes")).toBe(
      "Coupes: BMW 430i near 10001",
    );
    expect(defaultSearchName({ ...bmw, type: "" })).toBe("BMW 430i near 10001");
  });
});

describe("saved searches after a refresh", () => {
  beforeEach(() => vi.stubGlobal("localStorage", fakeStorage()));

  it("are still there, with their filters and seen listings", () => {
    const first = addSavedSearch([], "430i", bmw, ["VIN1"], "s1");
    if ("error" in first) throw new Error(first.error);
    saveSavedSearches(first.searches);
    expect(loadSavedSearches()).toEqual(first.searches);
  });

  it("leave out a saved search that doesn't look right", () => {
    localStorage.setItem(
      "carpick.saved-searches",
      JSON.stringify([
        { id: "s1", name: "ok", ...bmw, seen: [] },
        { id: "s2", name: "bad zip", ...bmw, zip: "1001", seen: [] },
      ]),
    );
    expect(loadSavedSearches().map((search) => search.id)).toEqual(["s1"]);
  });
});

describe("the last ZIP searched", () => {
  beforeEach(() => vi.stubGlobal("localStorage", fakeStorage()));

  it("is remembered for Find similar cars, and only when it's a real ZIP", () => {
    expect(loadLastSearchZip()).toBeNull();
    saveLastSearchZip("47901");
    expect(loadLastSearchZip()).toBe("47901");
    saveLastSearchZip("618");
    expect(loadLastSearchZip()).toBe("47901");
  });
});

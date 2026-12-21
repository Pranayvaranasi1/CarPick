import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { loadLastLocation, saveLastLocation } from "./lastLocationStore";

describe("last location", () => {
  beforeEach(() => {
    const items = new Map<string, string>();
    vi.stubGlobal("localStorage", {
      getItem: (key: string) => items.get(key) ?? null,
      setItem: (key: string, value: string) => void items.set(key, value),
    });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("starts blank before any car has a location", () => {
    expect(loadLastLocation()).toBeUndefined();
  });

  it("remembers the last place across a reload", () => {
    const lafayette = { label: "Lafayette, IN", lat: 40.42, lon: -86.88 };
    saveLastLocation(lafayette);
    expect(loadLastLocation()).toEqual(lafayette);
  });

  it("ignores a damaged saved place instead of crashing", () => {
    localStorage.setItem("used-car-compare.last-location", '{"label":"x"}');
    expect(loadLastLocation()).toBeUndefined();
    localStorage.setItem("used-car-compare.last-location", "{not json");
    expect(loadLastLocation()).toBeUndefined();
  });
});

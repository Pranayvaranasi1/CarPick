import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { loadSavedTheme, saveTheme, startingTheme } from "./themeStore";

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

describe("theme storage", () => {
  beforeEach(() => {
    vi.stubGlobal("localStorage", fakeStorage());
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("follows a dark device on a first visit", () => {
    expect(startingTheme(loadSavedTheme(), true)).toBe("dark");
  });

  it("follows a light device on a first visit", () => {
    expect(startingTheme(loadSavedTheme(), false)).toBe("light");
  });

  it("keeps the picked light mode on a dark device after a reload", () => {
    saveTheme("light");
    expect(startingTheme(loadSavedTheme(), true)).toBe("light");
  });

  it("keeps the picked dark mode on a light device after a reload", () => {
    saveTheme("dark");
    expect(startingTheme(loadSavedTheme(), false)).toBe("dark");
  });

  it("ignores an unknown stored value and follows the device", () => {
    localStorage.setItem("carpick.theme", "purple");
    expect(startingTheme(loadSavedTheme(), true)).toBe("dark");
  });
});

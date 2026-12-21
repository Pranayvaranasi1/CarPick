import { describe, expect, it } from "vitest";
import {
  accountInUse,
  markSynced,
  mergeGuestInto,
  parseCloudCopy,
  readSnapshot,
  shouldOfferGuest,
  switchToAccount,
  switchToGuest,
  syncOnOpen,
  unsavedChanges,
  type CloudCopy,
} from "./syncRules";

/** A stand-in for one browser's localStorage, since the tests run outside a browser. */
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

const CARS = "used-car-compare.listings";
const SEARCHES = "carpick.saved-searches";
const MUST_HAVES = "carpick.must-haves";

const bmw = { id: "c1", vin: "WBA63DA03TCV21978", notes: "Loved it" };
const civic = { id: "c2", vin: "2HGFE2F59NH000001", notes: "" };
const search = { id: "s1", name: "BMW 430i near 10001" };

/** A guest who saved the BMW (with a note), one search and a must-have. */
function guestBrowser(): Storage {
  const storage = fakeStorage();
  storage.setItem(CARS, JSON.stringify([bmw]));
  storage.setItem(SEARCHES, JSON.stringify([search]));
  storage.setItem(MUST_HAVES, '["CarPlay"]');
  storage.setItem("carpick.theme", "dark");
  return storage;
}

/** A cloud copy saved by another browser at this time. */
function cloudCopy(data: Record<string, string>, at: number): CloudCopy {
  return { data, updatedAt: at };
}

describe("logging in", () => {
  it("can bring the guest's cars, notes, searches and settings into a new account", () => {
    const browser = guestBrowser();
    switchToAccount(browser, "testuser", null, true);
    expect(accountInUse(browser)).toBe("testuser");
    expect(JSON.parse(browser.getItem(CARS)!)).toEqual([bmw]);
    expect(browser.getItem(SEARCHES)).toBe(JSON.stringify([search]));
    expect(browser.getItem(MUST_HAVES)).toBe('["CarPlay"]');
    // Brought-over progress is a change the cloud doesn't have yet.
    expect(unsavedChanges(browser)).not.toBeNull();
  });

  it("can leave the guest's progress out, showing only the account's", () => {
    const browser = guestBrowser();
    switchToAccount(
      browser,
      "testuser",
      cloudCopy({ [CARS]: JSON.stringify([civic]) }, 100),
      false,
    );
    expect(JSON.parse(browser.getItem(CARS)!)).toEqual([civic]);
    expect(browser.getItem(SEARCHES)).toBeNull();
    expect(unsavedChanges(browser)).toBeNull();
  });

  it("adds guest cars to an account's cars without replacing or doubling any", () => {
    const merged = mergeGuestInto(
      {
        [CARS]: JSON.stringify([civic, { ...bmw, id: "other", notes: "Mine" }]),
        [MUST_HAVES]: "[]",
      },
      {
        [CARS]: JSON.stringify([bmw, { id: "c3", vin: "" }]),
        [MUST_HAVES]: '["CarPlay"]',
      },
    );
    expect(
      JSON.parse(merged[CARS]).map((car: { id: string }) => car.id),
    ).toEqual(["c2", "other", "c3"]);
    // The account's own settings stay.
    expect(merged[MUST_HAVES]).toBe("[]");
  });

  it("only offers the guest's progress again after it changes", () => {
    const browser = guestBrowser();
    const guest = readSnapshot(browser);
    expect(shouldOfferGuest(browser, "testuser", guest)).toBe(true);
    switchToAccount(browser, "testuser", null, false);
    switchToGuest(browser);
    expect(shouldOfferGuest(browser, "testuser", readSnapshot(browser))).toBe(
      false,
    );
    // Another account still gets asked.
    expect(shouldOfferGuest(browser, "friend", readSnapshot(browser))).toBe(
      true,
    );
    browser.setItem(SEARCHES, "[]");
    expect(shouldOfferGuest(browser, "testuser", readSnapshot(browser))).toBe(
      true,
    );
  });

  it("doesn't offer anything when the guest saved no cars or searches", () => {
    expect(shouldOfferGuest(fakeStorage(), "testuser", {})).toBe(false);
  });
});

describe("signing out", () => {
  it("goes back to just the guest's progress, with nothing from the account", () => {
    const browser = guestBrowser();
    switchToAccount(
      browser,
      "testuser",
      cloudCopy(
        { [CARS]: JSON.stringify([civic]), "carpick.garage": "{}" },
        100,
      ),
      false,
    );
    browser.setItem("carpick.yearly-miles", "9000");
    switchToGuest(browser);
    expect(accountInUse(browser)).toBeNull();
    expect(JSON.parse(browser.getItem(CARS)!)).toEqual([bmw]);
    expect(browser.getItem(SEARCHES)).toBe(JSON.stringify([search]));
    expect(browser.getItem("carpick.garage")).toBeNull();
    expect(browser.getItem("carpick.yearly-miles")).toBeNull();
    // The theme belongs to the device, so it's never swapped.
    expect(browser.getItem("carpick.theme")).toBe("dark");
    expect(browser.getItem("carpick.guest-copy." + CARS)).toBeNull();
  });
});

describe("syncing two browsers", () => {
  it("loads a note added in another browser, and uploads this one's changes", () => {
    // Laptop logs in and uploads.
    const laptop = fakeStorage();
    switchToAccount(
      laptop,
      "testuser",
      cloudCopy({ [CARS]: JSON.stringify([bmw]) }, 100),
      false,
    );
    expect(
      syncOnOpen(laptop, cloudCopy({ [CARS]: JSON.stringify([bmw]) }, 100)),
    ).toBe("nothing");

    // Phone logs in, adds a note, and saves it to the cloud at time 200.
    const phone = fakeStorage();
    switchToAccount(
      phone,
      "testuser",
      cloudCopy({ [CARS]: JSON.stringify([bmw]) }, 100),
      false,
    );
    phone.setItem(CARS, JSON.stringify([{ ...bmw, notes: "Ask about tires" }]));
    const changed = unsavedChanges(phone)!;
    expect(changed).not.toBeNull();
    markSynced(phone, changed, 200);
    expect(unsavedChanges(phone)).toBeNull();

    // The laptop refreshes: the cloud is newer, so it downloads the note.
    expect(syncOnOpen(laptop, cloudCopy(changed, 200))).toBe("download");

    // If the laptop changed something meanwhile, its newer save wins instead.
    laptop.setItem(MUST_HAVES, '["Sunroof"]');
    expect(syncOnOpen(laptop, cloudCopy(changed, 200))).toBe("upload");
  });

  it("uploads when the account has nothing in the cloud yet", () => {
    const browser = fakeStorage();
    switchToAccount(browser, "testuser", null, false);
    expect(syncOnOpen(browser, null)).toBe("upload");
  });
});

describe("cloud copies", () => {
  it("are only loaded when they look right", () => {
    expect(
      parseCloudCopy(JSON.stringify({ [CARS]: "[]", junk: "x" }), 5),
    ).toEqual({
      data: { [CARS]: "[]" },
      updatedAt: 5,
    });
    expect(parseCloudCopy("not json", 5)).toBeNull();
    expect(parseCloudCopy("[]", 5)).toBeNull();
    expect(parseCloudCopy("{}", "5")).toBeNull();
  });
});

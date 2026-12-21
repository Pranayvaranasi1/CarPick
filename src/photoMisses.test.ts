import { describe, expect, it } from "vitest";
import {
  missedRecently,
  PHOTO_MISSES_KEY,
  photoKey,
  readPhotoMisses,
  withMiss,
} from "./photoMisses";

const storageWith = (text: string | null) => ({ getItem: () => text });

describe("Photos not found", () => {
  const key = photoKey({ make: "BMW", model: "X4", year: 2022 });

  it("doesn't ask again for two weeks after a photo wasn't found", () => {
    const misses = withMiss({}, key, "2026-12-01");
    expect(missedRecently(misses, key, "2026-12-01")).toBe(true);
    expect(missedRecently(misses, key, "2026-12-14")).toBe(true);
    expect(missedRecently(misses, key, "2026-12-15")).toBe(false);
    expect(missedRecently(misses, "toyota|camry|2020", "2026-12-01")).toBe(
      false,
    );
  });

  it("forgets old misses when it remembers a new one", () => {
    const old = withMiss({}, "toyota|camry|2020", "2026-10-01");
    expect(withMiss(old, key, "2026-12-01")).toEqual({ [key]: "2026-12-01" });
  });

  it("ignores edited or broken storage", () => {
    expect(readPhotoMisses(storageWith(null))).toEqual({});
    expect(readPhotoMisses(storageWith("not json"))).toEqual({});
    expect(readPhotoMisses(storageWith("[1]"))).toEqual({});
    expect(
      readPhotoMisses(
        storageWith(JSON.stringify({ [key]: "2026-12-01", bad: 5, x: "soon" })),
      ),
    ).toEqual({ [key]: "2026-12-01" });
    expect(PHOTO_MISSES_KEY).toBe("carpick-photo-misses");
  });
});

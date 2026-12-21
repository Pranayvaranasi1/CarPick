import type { CarLocation } from "./listing";
import { isCarLocation } from "./listingStore";

const STORAGE_KEY = "used-car-compare.last-location";

/** The last place the user gave a car, so the next car can start there. */
export function loadLastLocation(): CarLocation | undefined {
  try {
    const parsed: unknown = JSON.parse(
      localStorage.getItem(STORAGE_KEY) ?? "null",
    );
    return isCarLocation(parsed) ? parsed : undefined;
  } catch {
    return undefined;
  }
}

/** Remembers a place; failing to save only means the next car starts blank. */
export function saveLastLocation(location: CarLocation): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(location));
  } catch {
    // Private browsing can refuse storage; the location field just starts empty.
  }
}

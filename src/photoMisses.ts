/**
 * Kinds of car (make, model and year) that the dealer-data source had no photo of, and when it
 * said so. With Visor every look is billed, so a car added by hand that has no photo isn't
 * asked about again each time CarPick opens, only after a couple of weeks.
 */
export type PhotoMisses = Record<string, string>;

export const PHOTO_MISSES_KEY = "carpick-photo-misses";
/** Days before asking again for a photo that wasn't found. */
export const PHOTO_MISS_DAYS = 14;

export function photoKey(car: {
  make: string;
  model: string;
  year: number;
}): string {
  return `${car.make}|${car.model}|${car.year}`.toLowerCase();
}

/** The saved misses, keeping only well-formed ones so edited storage can't break anything. */
export function readPhotoMisses(
  storage: Pick<Storage, "getItem">,
): PhotoMisses {
  try {
    const parsed = JSON.parse(storage.getItem(PHOTO_MISSES_KEY) ?? "{}");
    if (typeof parsed !== "object" || parsed === null || Array.isArray(parsed))
      return {};
    return Object.fromEntries(
      Object.entries(parsed).filter(
        (entry): entry is [string, string] =>
          typeof entry[1] === "string" && /^\d{4}-\d{2}-\d{2}$/.test(entry[1]),
      ),
    );
  } catch {
    return {};
  }
}

/** True when this kind of car had no photo within the last two weeks. */
export function missedRecently(
  misses: PhotoMisses,
  key: string,
  today: string,
): boolean {
  const when = misses[key];
  if (when === undefined) return false;
  const days = (Date.parse(today) - Date.parse(when)) / 86_400_000;
  return days >= 0 && days < PHOTO_MISS_DAYS;
}

/** Remembers a miss, dropping ones old enough to ask about again. */
export function withMiss(
  misses: PhotoMisses,
  key: string,
  today: string,
): PhotoMisses {
  const kept = Object.entries(misses).filter(([other]) =>
    missedRecently(misses, other, today),
  );
  return { ...Object.fromEntries(kept), [key]: today };
}

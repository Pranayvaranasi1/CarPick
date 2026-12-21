import {
  MAX_LOCATION_LENGTH,
  isZipCode,
  type CarLocation,
  type Listing,
} from "./listing";

// OpenStreetMap's free place search. It asks apps to send at most one request a
// second, which CarPick keeps to by only looking a place up when a car is saved.
const SEARCH_API = "https://nominatim.openstreetmap.org/search";

const REQUEST_TIMEOUT_MS = 10_000;

/**
 * Finds a US city, address or ZIP code on the map. Resolves to null when nothing
 * matches, and rejects when the lookup service can't be reached.
 */
export async function findPlace(
  query: string,
  fetchFn: typeof fetch = fetch,
): Promise<CarLocation | null> {
  const label = query.trim();
  // US only, so a ZIP like "47901" isn't matched to a postcode in another country, and a
  // ZIP is searched as a postal code so it can't match a street or town name.
  const place = isZipCode(label)
    ? `postalcode=${label}`
    : `q=${encodeURIComponent(label)}`;
  const url = `${SEARCH_API}?format=jsonv2&limit=1&countrycodes=us&${place}`;
  const response = await fetchFn(url, {
    signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
  });
  if (!response.ok) throw new Error(`Place search returned ${response.status}`);
  const results: unknown = await response.json();
  if (!Array.isArray(results)) throw new Error("Unexpected place search reply");
  if (results.length === 0) return null;

  const { lat, lon } = results[0] as { lat?: unknown; lon?: unknown };
  const latitude = Number(lat);
  const longitude = Number(lon);
  if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) return null;
  return { label, lat: latitude, lon: longitude };
}

/**
 * What the user typed in a Location field, as a spot on the map. Blank means no
 * location, and text that still matches the current location is kept without
 * looking it up again.
 */
export async function resolveLocation(
  text: string,
  current: CarLocation | undefined,
  fetchFn: typeof fetch = fetch,
): Promise<{ location: CarLocation | undefined } | { error: string }> {
  const place = text.trim();
  if (place === "") return { location: undefined };
  if (place === current?.label) return { location: current };
  if (place.length > MAX_LOCATION_LENGTH)
    return { error: "Location is too long." };
  try {
    const location = await findPlace(place, fetchFn);
    return location
      ? { location }
      : {
          error: "Couldn't find that ZIP code. Check it and try again.",
        };
  } catch {
    return {
      error:
        "Couldn't reach the map service. Check your connection and try again.",
    };
  }
}

/** A copy of the listing placed at this location. */
export function withLocation(
  listing: Listing,
  location: CarLocation | undefined,
): Listing {
  return listing.with({ location });
}

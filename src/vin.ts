const VIN_API =
  "https://vpic.nhtsa.dot.gov/api/vehicles/DecodeVinValuesExtended";
const REQUEST_TIMEOUT_MS = 10_000;

/** How NHTSA lists a piece of equipment for the model the VIN belongs to. */
export type Fitment = "Standard" | "Optional" | "Not Available";

/** What NHTSA's VIN decoder said about one car. */
export interface VinCheck {
  vin: string;
  /** "2019 Toyota Camry". */
  title: string;
  /** NHTSA's trim, often a group like "L/LE/SE/XLE"; empty when it doesn't say. */
  trim: string;
  /** Equipment NHTSA lists, by CarPick's must-have id. */
  equipment: Partial<Record<string, Fitment>>;
  /** True when the VIN's check digit doesn't add up, a sign it was copied wrong. */
  checkDigitWrong: boolean;
  /** The day it was checked (YYYY-MM-DD). */
  date: string;
}

/** NHTSA's field for each must-have it knows about. Everything else stays with the dealer. */
const EQUIPMENT_FIELDS: Record<string, string> = {
  "backup-camera": "RearVisibilitySystem",
  "adaptive-cruise": "AdaptiveCruiseControl",
  "lane-keep": "LaneKeepSystem",
  "blind-spot": "BlindSpotMon",
  // Push-button start, which comes with a key that unlocks the doors without using it.
  keyless: "KeylessIgnition",
};

/**
 * Must-haves the VIN itself settles for this exact car: its drive type ("AWD/All-Wheel Drive",
 * "4WD/4-Wheel Drive/4x4" or "4x2") and how many rows of seats it has.
 */
const VIN_FACTS: Record<
  string,
  (result: Record<string, string>) => Fitment | undefined
> = {
  awd: (result) => {
    const drive = (result.DriveType ?? "").trim();
    if (drive === "") return undefined;
    return /AWD|4WD|4x4|All-Wheel|4-Wheel/i.test(drive)
      ? "Standard"
      : "Not Available";
  },
  "third-row": (result) => {
    const rows = Number((result.SeatRows ?? "").trim());
    if (!Number.isInteger(rows) || rows < 1) return undefined;
    return rows >= 3 ? "Standard" : "Not Available";
  },
};

/** The must-have ids NHTSA's decoder can say something about. */
export const VIN_FEATURE_IDS = [
  ...Object.keys(EQUIPMENT_FIELDS),
  ...Object.keys(VIN_FACTS),
];

/** A VIN as typed, cleaned up: no spaces or dashes, upper case. */
export function normalizeVin(text: string): string {
  return text.replace(/[\s-]/g, "").toUpperCase();
}

/** Why a VIN can't be real, or null when its shape is fine. */
export function vinError(vin: string): string | null {
  if (vin === "") return "Paste the VIN from the listing first.";
  if (vin.length !== 17)
    return `A VIN has 17 characters; this one has ${vin.length}.`;
  if (/[IOQ]/.test(vin))
    return "VINs never use the letters I, O or Q. Check for a 1 or a 0.";
  if (!/^[A-Z0-9]{17}$/.test(vin))
    return "A VIN uses only letters and numbers.";
  return null;
}

const LETTER_VALUES: Record<string, number> = {
  A: 1,
  B: 2,
  C: 3,
  D: 4,
  E: 5,
  F: 6,
  G: 7,
  H: 8,
  J: 1,
  K: 2,
  L: 3,
  M: 4,
  N: 5,
  P: 7,
  R: 9,
  S: 2,
  T: 3,
  U: 4,
  V: 5,
  W: 6,
  X: 7,
  Y: 8,
  Z: 9,
};
const POSITION_WEIGHTS = [8, 7, 6, 5, 4, 3, 2, 10, 0, 9, 8, 7, 6, 5, 4, 3, 2];

/** The 9th character every North American VIN must have, worked out from the other 16. */
export function checkDigit(vin: string): string {
  const total = [...vin].reduce((sum, char, i) => {
    const value = /\d/.test(char) ? Number(char) : (LETTER_VALUES[char] ?? 0);
    return sum + value * POSITION_WEIGHTS[i];
  }, 0);
  const remainder = total % 11;
  return remainder === 10 ? "X" : String(remainder);
}

/** Asks NHTSA what it knows about a VIN. Throws if NHTSA can't be reached or can't read it. */
export async function checkVin(
  vin: string,
  today: string,
  fetchFn: typeof fetch = fetch,
): Promise<VinCheck> {
  const response = await fetchFn(
    `${VIN_API}/${encodeURIComponent(vin)}?format=json`,
    {
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    },
  );
  if (!response.ok) throw new Error(`NHTSA answered ${response.status}`);
  const json = (await response.json()) as {
    Results?: Record<string, string>[];
  };
  const result = json.Results?.[0];
  if (!result || !result.Make) throw new Error("NHTSA couldn't read this VIN");
  return vinCheckFromResult(vin, result, today);
}

/** Turns NHTSA's decoded fields into CarPick's VIN check. */
export function vinCheckFromResult(
  vin: string,
  result: Record<string, string>,
  today: string,
): VinCheck {
  const equipment: Partial<Record<string, Fitment>> = {};
  for (const [id, field] of Object.entries(EQUIPMENT_FIELDS)) {
    const value = (result[field] ?? "").trim();
    if (
      value === "Standard" ||
      value === "Optional" ||
      value === "Not Available"
    )
      equipment[id] = value;
  }
  for (const [id, fact] of Object.entries(VIN_FACTS)) {
    const fitment = fact(result);
    if (fitment) equipment[id] = fitment;
  }
  return {
    vin,
    title: [result.ModelYear, titleCase(result.Make), result.Model]
      .filter(Boolean)
      .join(" "),
    trim: (result.Trim ?? "").trim(),
    equipment,
    checkDigitWrong: checkDigit(vin) !== vin[8],
    date: today,
  };
}

/** The must-haves NHTSA lists as standard for this VIN. */
export function standardFeatures(check: VinCheck): string[] {
  return Object.entries(check.equipment)
    .filter(([, fitment]) => fitment === "Standard")
    .map(([id]) => id);
}

/** The line shown under a must-have the VIN check knows about. */
export function fitmentNote(fitment: Fitment): string {
  return fitment === "Standard"
    ? "Standard on this model (NHTSA)"
    : fitment === "Optional"
      ? "Optional on this model (NHTSA): ask if this car has the package that adds it"
      : "Not available on this model (NHTSA)";
}

/** A well-formed saved VIN check, so edited storage can't break a card. */
export function isVinCheck(value: unknown): value is VinCheck {
  if (typeof value !== "object" || value === null) return false;
  const v = value as Record<string, unknown>;
  return (
    typeof v.vin === "string" &&
    vinError(v.vin) === null &&
    typeof v.title === "string" &&
    typeof v.trim === "string" &&
    typeof v.checkDigitWrong === "boolean" &&
    typeof v.date === "string" &&
    typeof v.equipment === "object" &&
    v.equipment !== null &&
    Object.values(v.equipment).every(
      (f) => f === "Standard" || f === "Optional" || f === "Not Available",
    )
  );
}

/** "TOYOTA" → "Toyota", "MERCEDES-BENZ" → "Mercedes-Benz". */
function titleCase(text: string | undefined): string {
  return (text ?? "")
    .toLowerCase()
    .replace(
      /(^|[\s-])([a-z])/g,
      (_, gap: string, letter: string) => gap + letter.toUpperCase(),
    );
}

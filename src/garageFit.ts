/** The inside of the user's garage, in inches. */
export interface Garage {
  widthIn: number;
  depthIn: number;
}

/** A car's outside size from the maker's spec sheet, in inches (width without mirrors). */
export interface CarSize {
  lengthIn: number;
  widthIn: number;
}

/** Room past the car's nose and tail to walk by and close the garage door. */
export const COMFORT_LENGTH_IN = 24;
/** Room beside a front door to open it all the way. */
export const FULL_DOOR_IN = 30;
/** Less than this beside the door and getting out is a squeeze. */
export const TIGHT_DOOR_IN = 24;

export type FitVerdict = "fits" | "tight" | "no";

export interface GarageFit {
  verdict: FitVerdict;
  /** Inches left over in depth; negative when the car is too long. */
  lengthSpare: number;
  /** Inches beside each side with the car centered; negative when it's too wide. */
  sideRoom: number;
  /** "Fits, 3 ft 11 in to spare" and so on. */
  lengthText: string;
  doorText: string;
  /** What to measure in person when the numbers are close. */
  measure: string[];
}

/** Checks a car against the garage: depth, then room beside the doors with the car centered. */
export function garageFit(garage: Garage, car: CarSize): GarageFit {
  const lengthSpare = round1(garage.depthIn - car.lengthIn);
  const sideRoom = round1((garage.widthIn - car.widthIn) / 2);

  const lengthText =
    lengthSpare < 0
      ? `Too long by ${feetAndInches(-lengthSpare)}`
      : lengthSpare < COMFORT_LENGTH_IN
        ? `Fits, but only ${feetAndInches(lengthSpare)} to spare`
        : `Fits, ${feetAndInches(lengthSpare)} to spare`;
  const doorText =
    sideRoom < 0
      ? `Too wide by ${inches(-sideRoom * 2)}`
      : sideRoom < TIGHT_DOOR_IN
        ? `Tight: ${inches(sideRoom)} beside each door, so you may have to squeeze out`
        : sideRoom < FULL_DOOR_IN
          ? `${inches(sideRoom)} beside each door: the front doors open part way (about ${FULL_DOOR_IN} in opens one fully)`
          : `${inches(sideRoom)} beside each door: room to open the doors fully`;

  const verdict: FitVerdict =
    lengthSpare < 0 || sideRoom < 0
      ? "no"
      : lengthSpare < COMFORT_LENGTH_IN || sideRoom < TIGHT_DOOR_IN
        ? "tight"
        : "fits";

  const measure: string[] = [];
  if (sideRoom >= 0 && sideRoom < FULL_DOOR_IN + 6) {
    measure.push(
      "How far this car's front door swings out when fully open, from the side of the car to the door's edge",
    );
    measure.push(
      "Your garage's real width between shelves, bins or anything else on the walls",
    );
  }
  if (sideRoom < FULL_DOOR_IN + 12)
    measure.push(
      "The car's width with the mirrors out (spec sheets usually leave them out)",
    );
  if (lengthSpare >= 0 && lengthSpare < COMFORT_LENGTH_IN + 12)
    measure.push(
      "Your garage's depth with the door closed, past any steps or storage at the back",
    );

  return { verdict, lengthSpare, sideRoom, lengthText, doorText, measure };
}

/** The garage size boxes: feet and inches for each side. */
export interface GarageInput {
  widthFt: string;
  widthIn: string;
  depthFt: string;
  depthIn: string;
}

/** Checks the garage boxes; a blank inches box counts as 0. */
export function parseGarage(
  input: GarageInput,
): { garage: Garage } | { errors: Partial<Record<"width" | "depth", string>> } {
  const errors: Partial<Record<"width" | "depth", string>> = {};
  const total = (
    ft: string,
    inch: string,
    name: "width" | "depth",
    max: number,
  ) => {
    const feet = wholeOrDecimal(ft);
    const extra = inch.trim() === "" ? 0 : wholeOrDecimal(inch);
    if (feet === null || extra === null || extra >= 12) {
      errors[name] = "Enter feet, and inches under 12, like 20 ft 6 in.";
      return 0;
    }
    const value = feet * 12 + extra;
    if (value < 60 || value > max) {
      errors[name] = `That doesn't look like a garage ${name}; check the feet.`;
      return 0;
    }
    return value;
  };
  const widthIn = total(input.widthFt, input.widthIn, "width", 600);
  const depthIn = total(input.depthFt, input.depthIn, "depth", 720);
  if (Object.keys(errors).length > 0) return { errors };
  return { garage: { widthIn, depthIn } };
}

/** Checks a car's length and width, typed in inches like 192.1. */
export function parseCarSize(
  lengthText: string,
  widthText: string,
): { size: CarSize } | { errors: Partial<Record<"length" | "width", string>> } {
  const errors: Partial<Record<"length" | "width", string>> = {};
  const lengthIn = wholeOrDecimal(lengthText);
  const widthIn = wholeOrDecimal(widthText);
  if (lengthIn === null || lengthIn < 100 || lengthIn > 300)
    errors.length = "Enter the length in inches, like 192.1.";
  if (widthIn === null || widthIn < 50 || widthIn > 110)
    errors.width = "Enter the width in inches, like 72.4.";
  if (Object.keys(errors).length > 0) return { errors };
  return { size: { lengthIn: lengthIn!, widthIn: widthIn! } };
}

const GARAGE_KEY = "carpick.garage";

export function loadGarage(): Garage | null {
  try {
    const parsed: unknown = JSON.parse(
      localStorage.getItem(GARAGE_KEY) ?? "null",
    );
    return isGarage(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

export function saveGarage(garage: Garage): boolean {
  try {
    localStorage.setItem(GARAGE_KEY, JSON.stringify(garage));
    return true;
  } catch {
    return false;
  }
}

function isGarage(value: unknown): value is Garage {
  if (typeof value !== "object" || value === null) return false;
  const v = value as Record<string, unknown>;
  return isPositive(v.widthIn) && isPositive(v.depthIn);
}

/** A well-formed saved car size, so edited storage can't break a card. */
export function isCarSize(value: unknown): value is CarSize {
  if (typeof value !== "object" || value === null) return false;
  const v = value as Record<string, unknown>;
  return isPositive(v.lengthIn) && isPositive(v.widthIn);
}

/** Rounded to the inch: 47.9 → "4 ft", 29.3 → "2 ft 5 in", 8 → "8 in". */
export function feetAndInches(totalInches: number): string {
  const rounded = Math.round(totalInches);
  const feet = Math.floor(rounded / 12);
  const rest = rounded % 12;
  if (feet === 0) return `${rest} in`;
  return rest === 0 ? `${feet} ft` : `${feet} ft ${rest} in`;
}

function inches(value: number): string {
  return `${Number.isInteger(value) ? value : value.toFixed(1)} in`;
}

function isPositive(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value) && value > 0;
}

function wholeOrDecimal(text: string): number | null {
  const cleaned = text
    .trim()
    .replace(/["”]|in$|ft$/g, "")
    .trim();
  return /^\d+(\.\d+)?$/.test(cleaned) ? Number(cleaned) : null;
}

function round1(value: number): number {
  return Math.round(value * 10) / 10;
}

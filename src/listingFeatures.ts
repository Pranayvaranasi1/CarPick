import type { Feature } from "./mustHaves";

/**
 * How dealer listings name each common must-have, across brands. One name is enough: "Apple
 * CarPlay" alone counts for "Apple CarPlay / Android Auto", BMW's "Active Cruise Control" and
 * Hyundai's "Smart Cruise Control" for adaptive cruise, Ford's "BLIS" for blind spot. Each is
 * checked within one listed item, so words from neighboring items can't combine. Leatherette
 * is fake leather and a leather steering wheel isn't seats, so neither counts as leather seats.
 */
const LISTING_NAMES: Record<string, RegExp> = {
  // "Heated Seats", "Heated Front Bucket Seats", "Heated driver seat"…
  "heated-seats": /\bheated\b(?:[\w\s/&-]{0,30})\bseats?\b/i,
  "blind-spot": /\bblind[\s-]?(?:spot|zone)\b|\bBLIS\b|\bBSM\b/i,
  carplay: /\b(?:apple\s*)?car\s?play\b|\bandroid\s*auto\b/i,
  "backup-camera":
    /\b(?:back[\s-]?up|rear[\s-]?view|rear[\s-]?vision|reversing|reverse|rear|parking|surround[\s-]?view|360[\s-]?(?:degree|°)?)\s+camera\b|\bcamera\s+rear\b|\bparkview\b/i,
  "adaptive-cruise":
    /\b(?:adaptive|active|dynamic|intelligent|radar|smart)\s+(?:radar\s+)?(?:speed\s+)?cruise\b|\bdistronic\b/i,
  "lane-keep":
    /\blane[\s-]?(?:keep(?:ing)?|centering|centring|tracing|following)\b|\bLKAS\b/i,
  sunroof:
    /\b(?:sun|moon)[\s-]?roof\b|\bpanoram(?:ic|a)\s+(?:glass\s+|vista\s+)?(?:sun)?roof\b|\bvista\s*roof\b/i,
  "remote-start": /\bremote\s+(?:engine\s+)?start(?:er|ing)?\b/i,
  awd: /\bAWD\b|\ball[\s-]?wheel[\s-]?drive\b|\b4WD\b|\b4x4\b|\bfour[\s-]?wheel[\s-]?drive\b|\bxDrive\b|\b4MATIC\b|\b4MOTION\b|\bquattro\b/i,
  keyless:
    /\bkeyless\b|\bsmart\s*key\b|\bsmart\s+entry\b|\bintelligent\s+key\b|\bproximity\s+key\b|\bcomfort\s+access\b|\bpush[\s-]?button\s+start\b/i,
  // Leather seats, not a leather steering wheel or shift knob.
  leather:
    /\bleather(?:[\s-]?trimmed)?\s+(?:seats?|seating|upholstery|interior|trim)\b|\b(?:vernasca|nappa|dakota|merino|perforated)\s+leather\b/i,
  "third-row":
    /\b(?:third|3rd)[\s-]?row\b|\b[78][\s-]?passenger\b|\bseating\s+(?:for|capacity:?)\s+[78]\b/i,
};

/** A listing's features one by one: its lines, and the items in comma or bullet lists. */
function listedItems(text: string): string[] {
  return text
    .split(/[\n\r,;•|]+/)
    .map((item) => item.replace(/\s+/g, " ").trim())
    .filter((item) => item !== "");
}

/**
 * The must-haves a dealer listing's text says the car has: the common ones by any of their
 * usual names, and the user's own by their exact words.
 */
export function featuresInText(
  text: string,
  features: readonly Feature[],
): string[] {
  const items = listedItems(text);
  return features
    .filter((feature) => {
      const pattern = LISTING_NAMES[feature.id];
      if (pattern) return items.some((item) => pattern.test(item));
      // The user's own words, ignoring punctuation: "Harman Kardon" finds "harman/kardon®".
      const wanted = ` ${plainWords(feature.label)} `;
      return items.some((item) => ` ${plainWords(item)} `.includes(wanted));
    })
    .map((feature) => feature.id);
}

/** Lower-case letters and numbers only, single spaces between words. */
function plainWords(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();
}

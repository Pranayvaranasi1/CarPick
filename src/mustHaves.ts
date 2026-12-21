import { formatPrice } from "./format";

/** A feature the user wants in their next car. */
export interface Feature {
  id: string;
  label: string;
  /** True when a car without it is out; left out means nice to have. */
  dealbreaker?: boolean;
}

/** Whether a car has a feature: yes, no, or (left out) not sure yet. */
export type FeatureAnswer = "yes" | "no";
export type FeatureAnswers = Readonly<Record<string, FeatureAnswer>>;

/**
 * Where a "Has it" that CarPick filled in came from: the car's own dealer listing, or its VIN
 * (equipment NHTSA lists as standard for it). Answers the user set have no source.
 */
export type FeatureSource = "listing" | "vin";
export type FeatureSources = Readonly<Record<string, FeatureSource>>;

/** Common features to pick from; the user can add their own too. */
export const FEATURE_OPTIONS: readonly Feature[] = [
  { id: "heated-seats", label: "Heated seats" },
  { id: "blind-spot", label: "Blind spot monitoring" },
  { id: "carplay", label: "Apple CarPlay / Android Auto" },
  { id: "backup-camera", label: "Backup camera" },
  { id: "adaptive-cruise", label: "Adaptive cruise control" },
  { id: "lane-keep", label: "Lane keep assist" },
  { id: "sunroof", label: "Sunroof" },
  { id: "remote-start", label: "Remote start" },
  { id: "awd", label: "AWD" },
  { id: "keyless", label: "Keyless entry" },
  { id: "leather", label: "Leather seats" },
  { id: "third-row", label: "Third row" },
];

const STORAGE_KEY = "carpick.must-haves";
export const MAX_FEATURES = 20;
export const MAX_FEATURE_LENGTH = 40;

/** The features the user picked, kept between visits. */
export function loadMustHaves(): Feature[] {
  try {
    const parsed: unknown = JSON.parse(
      localStorage.getItem(STORAGE_KEY) ?? "[]",
    );
    return Array.isArray(parsed)
      ? parsed
          .filter(isFeature)
          .slice(0, MAX_FEATURES)
          .map(({ id, label, dealbreaker }) =>
            dealbreaker === true ? { id, label, dealbreaker } : { id, label },
          )
      : [];
  } catch {
    return [];
  }
}

export function saveMustHaves(features: readonly Feature[]): boolean {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(features));
    return true;
  } catch {
    return false;
  }
}

/** The cars marked "Has it" for every picked feature (by the user, or filled in). */
export function confirmedMatches<T extends { features?: FeatureAnswers }>(
  listings: readonly T[],
  picked: readonly Feature[],
): T[] {
  return listings.filter((listing) =>
    picked.every((feature) => listing.features?.[feature.id] === "yes"),
  );
}

/**
 * Marks features "Has it" from the listing or the VIN, remembering where each came from, but
 * only ones the user hasn't answered: their own answers always win.
 */
export function fillAnswers(
  car: { features?: FeatureAnswers; featureSources?: FeatureSources },
  featureIds: readonly string[],
  source: FeatureSource,
): { features: FeatureAnswers; featureSources: FeatureSources } {
  const features: Record<string, FeatureAnswer> = { ...car.features };
  const featureSources: Record<string, FeatureSource> = {
    ...car.featureSources,
  };
  for (const id of featureIds)
    if (features[id] === undefined) {
      features[id] = "yes";
      featureSources[id] = source;
    }
  return { features, featureSources };
}

/** The car's sources without one feature's, once the user answers it themselves. */
export function withoutSource(
  sources: FeatureSources | undefined,
  featureId: string,
): FeatureSources | undefined {
  if (sources?.[featureId] === undefined) return sources;
  const next = { ...sources };
  delete next[featureId];
  return Object.keys(next).length > 0 ? next : undefined;
}

/** A well-formed saved set of sources, so edited storage can't break a card. */
export function isFeatureSources(value: unknown): value is FeatureSources {
  return (
    typeof value === "object" &&
    value !== null &&
    !Array.isArray(value) &&
    Object.values(value).every(
      (source) => source === "listing" || source === "vin",
    )
  );
}

/** What CarPick knows about one must-have on one car, and how it knows. */
export interface FeatureEvidence {
  feature: Feature;
  answer: FeatureAnswer | "unsure";
  /** "you" for an answer marked in the car's checklist; null while not sure. */
  source: FeatureSource | "you" | null;
}

/** For each picked must-have: has it, doesn't or not sure, and where that came from. */
export function featureEvidence(
  car: { features?: FeatureAnswers; featureSources?: FeatureSources },
  picked: readonly Feature[],
): FeatureEvidence[] {
  return picked.map((feature) => {
    const answer = car.features?.[feature.id];
    if (answer === undefined)
      return { feature, answer: "unsure", source: null };
    return {
      feature,
      answer,
      source: car.featureSources?.[feature.id] ?? "you",
    };
  });
}

/** "your checklist", "dealer listing", "VIN" or "not sure", for a card. */
export function evidenceLabel(evidence: FeatureEvidence): string {
  switch (evidence.source) {
    case "you":
      return "your checklist";
    case "listing":
      return "dealer listing";
    case "vin":
      return "VIN";
    default:
      return "not sure";
  }
}

/** The line under a filled-in "Has it" saying where it came from. */
export function sourceNote(source: FeatureSource): string {
  return source === "listing"
    ? "Filled in from this car's dealer listing"
    : "Filled in from this car's VIN (NHTSA lists it as standard)";
}

/**
 * Features the car's own dealer listing shows it has: AWD from its drivetrain (AWD or 4WD),
 * and a third row from its seats (7 or more).
 */
export function featuresFromListing(facts: {
  drivetrain?: string;
  seats?: number;
}): string[] {
  const ids: string[] = [];
  if (/^(AWD|4WD|4X4)$/i.test((facts.drivetrain ?? "").trim())) ids.push("awd");
  if ((facts.seats ?? 0) >= 7) ids.push("third-row");
  return ids;
}

/** Marks one picked feature as a dealbreaker or nice to have. */
export function setDealbreaker(
  picked: readonly Feature[],
  featureId: string,
  dealbreaker: boolean,
): Feature[] {
  return picked.map((feature) =>
    feature.id !== featureId
      ? feature
      : dealbreaker
        ? { id: feature.id, label: feature.label, dealbreaker: true }
        : { id: feature.id, label: feature.label },
  );
}

/** Adds one of the common features, or removes it if it's already picked. */
export function toggleMustHave(
  picked: readonly Feature[],
  feature: Feature,
): Feature[] {
  return picked.some((f) => f.id === feature.id)
    ? picked.filter((f) => f.id !== feature.id)
    : [...picked, feature];
}

/** Adds the user's own feature, or says why it can't be added. */
export function addCustomFeature(
  picked: readonly Feature[],
  text: string,
  newId: string,
): { features: Feature[] } | { error: string } {
  const label = text.trim().replace(/\s+/g, " ");
  if (label === "") return { error: "Type a feature first." };
  if (label.length > MAX_FEATURE_LENGTH)
    return { error: `Keep it under ${MAX_FEATURE_LENGTH} characters.` };
  if (picked.length >= MAX_FEATURES)
    return { error: `That's the most must-haves (${MAX_FEATURES}).` };
  const known = [...picked, ...FEATURE_OPTIONS];
  const same = known.find((f) => f.label.toLowerCase() === label.toLowerCase());
  if (same && picked.some((f) => f.id === same.id))
    return { error: "That's already one of your must-haves." };
  return { features: [...picked, same ?? { id: newId, label }] };
}

/** Sets or clears (undefined = not sure) one car's answer for a feature. */
export function setAnswer(
  answers: FeatureAnswers | undefined,
  featureId: string,
  answer: FeatureAnswer | undefined,
): Record<string, FeatureAnswer> {
  const next = { ...answers };
  if (answer === undefined) delete next[featureId];
  else next[featureId] = answer;
  return next;
}

export interface MustHaveStatus {
  has: Feature[];
  missing: Feature[];
  /** Still not sure: questions for the dealer. */
  ask: Feature[];
}

/** Sorts the user's must-haves for one car into has it, doesn't, and ask the dealer. */
export function mustHaveStatus(
  picked: readonly Feature[],
  answers: FeatureAnswers | undefined,
): MustHaveStatus {
  return {
    has: picked.filter((f) => answers?.[f.id] === "yes"),
    missing: picked.filter((f) => answers?.[f.id] === "no"),
    ask: picked.filter((f) => answers?.[f.id] === undefined),
  };
}

/** Dealbreakers first, so the questions that matter most are asked first. */
export function dealbreakersFirst(features: readonly Feature[]): Feature[] {
  return [
    ...features.filter((f) => f.dealbreaker),
    ...features.filter((f) => !f.dealbreaker),
  ];
}

/** Whether a car is out (missing a dealbreaker), still needs checking, or has them all. */
export function dealbreakerVerdict(
  status: MustHaveStatus,
): "missing" | "check" | "ok" {
  if (status.missing.some((f) => f.dealbreaker)) return "missing";
  if (status.ask.some((f) => f.dealbreaker)) return "check";
  return "ok";
}

/** A ready-to-send text asking the dealer about every feature still marked Not sure. */
export function dealerMessage(
  car: { title: string; price: number; vin?: string },
  ask: readonly Feature[],
): string {
  const vin = car.vin ? ` (VIN ${car.vin})` : "";
  return [
    `Hi! I'm interested in the ${car.title} you have listed for ${formatPrice(car.price)}${vin}.`,
    ask.length === 1
      ? "Before I come in, could you confirm whether it has this?"
      : "Before I come in, could you confirm whether it has each of these?",
    ...dealbreakersFirst(ask).map((feature) => `- ${feature.label}`),
    "Thanks!",
  ].join("\n");
}

/** "Has 1 of 3 · Missing: Blind spot monitoring". */
export function mustHaveSummary(status: MustHaveStatus): string {
  const total = status.has.length + status.missing.length + status.ask.length;
  const missing =
    status.missing.length > 0
      ? ` · Missing: ${status.missing.map((f) => f.label).join(", ")}`
      : "";
  return `Has ${status.has.length} of ${total}${missing}`;
}

function isFeature(value: unknown): value is Feature {
  if (typeof value !== "object" || value === null) return false;
  const v = value as Record<string, unknown>;
  return (
    typeof v.id === "string" &&
    typeof v.label === "string" &&
    v.label.length > 0 &&
    v.label.length <= MAX_FEATURE_LENGTH &&
    (v.dealbreaker === undefined || typeof v.dealbreaker === "boolean")
  );
}

/** A well-formed saved set of answers, so edited storage can't break a card. */
export function isFeatureAnswers(value: unknown): value is FeatureAnswers {
  return (
    typeof value === "object" &&
    value !== null &&
    !Array.isArray(value) &&
    Object.values(value).every((answer) => answer === "yes" || answer === "no")
  );
}

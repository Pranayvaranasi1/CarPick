/** Where the user stands on a car after test-driving it. */
export type Decision = "interested" | "more-info" | "pass";

export const DECISIONS: Decision[] = ["interested", "more-info", "pass"];

export const DECISION_NAMES: Record<Decision, string> = {
  interested: "Still interested",
  "more-info": "Need more info",
  pass: "Pass",
};

/** The user's own notes from a test drive. Every part is optional. */
export interface TestDrive {
  decision?: Decision;
  /** How it drove: acceleration, braking, steering, noise. */
  drove: string;
  comfort: string;
  visibility: string;
  concerns: string;
  /** The day the notes were last saved (YYYY-MM-DD, local time). */
  date: string;
}

/** The notes window's boxes, as typed. */
export interface TestDriveInput {
  decision: string;
  drove: string;
  comfort: string;
  visibility: string;
  concerns: string;
}

const NOTE_FIELDS = ["drove", "comfort", "visibility", "concerns"] as const;
/** Long enough for real notes typed on a phone, short enough to keep storage small. */
export const MAX_NOTE_LENGTH = 1000;

export function isDecision(value: unknown): value is Decision {
  return DECISIONS.includes(value as Decision);
}

/**
 * Checks the notes window and builds the notes to save. Blank boxes are fine; a note over
 * the length limit is an error. Returns undefined when everything is blank and no decision
 * is picked, so clearing the window removes the notes.
 */
export function parseTestDrive(
  input: TestDriveInput,
  today: string,
):
  | { ok: true; testDrive: TestDrive | undefined }
  | { ok: false; errors: Partial<Record<keyof TestDriveInput, string>> } {
  const errors: Partial<Record<keyof TestDriveInput, string>> = {};
  const decision = input.decision.trim();
  if (decision !== "" && !isDecision(decision))
    errors.decision = "Choose one of the three.";
  for (const field of NOTE_FIELDS)
    if (input[field].trim().length > MAX_NOTE_LENGTH)
      errors[field] =
        `Keep this under ${MAX_NOTE_LENGTH.toLocaleString("en-US")} characters.`;
  if (Object.keys(errors).length > 0) return { ok: false, errors };

  const notes = {
    drove: input.drove.trim(),
    comfort: input.comfort.trim(),
    visibility: input.visibility.trim(),
    concerns: input.concerns.trim(),
  };
  if (decision === "" && Object.values(notes).every((note) => note === ""))
    return { ok: true, testDrive: undefined };
  return {
    ok: true,
    testDrive: {
      ...notes,
      decision: isDecision(decision) ? decision : undefined,
      date: today,
    },
  };
}

/** A well-formed saved test drive, so edited storage can't break a card. */
export function isTestDrive(value: unknown): value is TestDrive {
  if (typeof value !== "object" || value === null) return false;
  const v = value as Record<string, unknown>;
  return (
    (v.decision === undefined || isDecision(v.decision)) &&
    NOTE_FIELDS.every(
      (field) =>
        typeof v[field] === "string" &&
        (v[field] as string).length <= MAX_NOTE_LENGTH,
    ) &&
    typeof v.date === "string" &&
    /^\d{4}-\d{2}-\d{2}$/.test(v.date)
  );
}

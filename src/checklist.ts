/** One thing to look at when seeing a car in person. */
export interface ChecklistItem {
  id: string;
  label: string;
  checked: boolean;
}

/** The things most worth checking on a used car, which every car starts with. */
export const DEFAULT_CHECKLIST: readonly { id: string; label: string }[] = [
  { id: "tires", label: "Tires: tread depth and even wear" },
  {
    id: "body",
    label: "Body: dents, scratches or rust, compared with the listing photos",
  },
  {
    id: "paint",
    label: "Panel gaps and mismatched paint (signs of a past accident)",
  },
  { id: "lights", label: "Lights and turn signals all work" },
  { id: "hood", label: "Under the hood: no leaks, oil and coolant look clean" },
  { id: "warnings", label: "No dashboard warning lights after starting" },
  { id: "brakes", label: "Brakes: no grinding or pulling" },
  { id: "controls", label: "A/C, heat, windows and locks work" },
  {
    id: "interior",
    label: "Interior: smells, stains, wear that doesn't match the mileage",
  },
  { id: "paperwork", label: "Paperwork: title, service records, VIN matches" },
];

export const MAX_ITEM_LENGTH = 120;
export const MAX_ITEMS = 40;

/** A car's checklist: its saved one, or the starting items, none checked. */
export function checklistOrDefault(
  saved: readonly ChecklistItem[] | undefined,
): ChecklistItem[] {
  return saved
    ? saved.map((item) => ({ ...item }))
    : DEFAULT_CHECKLIST.map((item) => ({ ...item, checked: false }));
}

/** Ticks or unticks one item. */
export function toggleItem(
  items: readonly ChecklistItem[],
  id: string,
): ChecklistItem[] {
  return items.map((item) =>
    item.id === id ? { ...item, checked: !item.checked } : { ...item },
  );
}

/** Adds the user's own item at the end, or says why it can't be added. */
export function addItem(
  items: readonly ChecklistItem[],
  text: string,
  newId: string,
): { items: ChecklistItem[] } | { error: string } {
  const label = text.trim().replace(/\s+/g, " ");
  if (label === "") return { error: "Type something to check first." };
  if (label.length > MAX_ITEM_LENGTH)
    return { error: `Keep it under ${MAX_ITEM_LENGTH} characters.` };
  if (items.length >= MAX_ITEMS)
    return { error: `That's the most items one car can have (${MAX_ITEMS}).` };
  if (items.some((item) => item.label.toLowerCase() === label.toLowerCase()))
    return { error: "That's already on the list." };
  return {
    items: [
      ...items.map((item) => ({ ...item })),
      { id: newId, label, checked: false },
    ],
  };
}

export function removeItem(
  items: readonly ChecklistItem[],
  id: string,
): ChecklistItem[] {
  return items.filter((item) => item.id !== id).map((item) => ({ ...item }));
}

/** "3 of 10 checked". */
export function progressText(items: readonly ChecklistItem[]): string {
  const done = items.filter((item) => item.checked).length;
  return `${done} of ${items.length} checked`;
}

/** A well-formed saved checklist, so edited storage can't break a card. */
export function isChecklist(value: unknown): value is ChecklistItem[] {
  return (
    Array.isArray(value) &&
    value.length <= MAX_ITEMS &&
    value.every((item) => {
      if (typeof item !== "object" || item === null) return false;
      const v = item as Record<string, unknown>;
      return (
        typeof v.id === "string" &&
        typeof v.label === "string" &&
        v.label.length > 0 &&
        v.label.length <= MAX_ITEM_LENGTH &&
        typeof v.checked === "boolean"
      );
    })
  );
}

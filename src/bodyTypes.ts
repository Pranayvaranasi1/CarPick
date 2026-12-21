/** The body styles a car can be filtered by, in the order the tiles show them. */
export const BODY_TYPES = [
  "pickup",
  "suv",
  "convertible",
  "coupe",
  "hatchback",
  "sedan",
  "wagon",
  "minivan",
] as const;

export type BodyType = (typeof BODY_TYPES)[number];

/** How each type is named: "Pickup" in the dropdown, "Pickups" on its tile. */
export const BODY_TYPE_NAMES: Record<BodyType, { one: string; many: string }> =
  {
    pickup: { one: "Pickup", many: "Pickups" },
    suv: { one: "SUV", many: "SUVs" },
    convertible: { one: "Convertible", many: "Convertibles" },
    coupe: { one: "Coupe", many: "Coupes" },
    hatchback: { one: "Hatchback", many: "Hatchbacks" },
    sedan: { one: "Sedan", many: "Sedans" },
    wagon: { one: "Wagon", many: "Wagons" },
    minivan: { one: "Minivan", many: "Minivans" },
  };

export function isBodyType(value: unknown): value is BodyType {
  return (BODY_TYPES as readonly unknown[]).includes(value);
}

export type NhtsaCategory = "car" | "mpv" | "truck";

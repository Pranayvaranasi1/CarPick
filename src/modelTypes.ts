import { POPULAR_MAKES } from "./carMakes";
import type { BodyType, NhtsaCategory } from "./bodyTypes";

/**
 * NHTSA only files models as cars, SUVs/vans ("MPV") or trucks, so it can't tell a sedan
 * from a coupe or an SUV from a minivan. This table fills that in, by make. Each rule is a
 * name (matching any model that starts with it, ignoring case and punctuation) or a pattern,
 * and the body types the model comes in. Rules are tried in order, so longer names come
 * before shorter ones they start with ("Corolla Cross" before "Corolla").
 */
type Rule = [string | RegExp, BodyType[]];

const S: BodyType = "sedan";
const C: BodyType = "coupe";
const H: BodyType = "hatchback";
const V: BodyType = "convertible";
const W: BodyType = "wagon";
const SUV: BodyType = "suv";
const PICKUP: BodyType = "pickup";
const MINIVAN: BodyType = "minivan";

const RULES: Readonly<Record<string, readonly Rule[]>> = {
  Acura: [
    ["ILX", [S]],
    ["TLX", [S]],
    ["RLX", [S]],
    ["TSX", [S, W]],
    ["TL", [S]],
    ["RL", [S]],
    ["Integra", [H]],
    ["NSX", [C]],
    ["RSX", [C]],
  ],
  "Alfa Romeo": [
    ["Giulia", [S]],
    ["4C", [C, V]],
    ["Stelvio", [SUV]],
    ["Tonale", [SUV]],
  ],
  "Aston Martin": [
    [/vantage/i, [C, V]],
    ["DBX", [SUV]],
    ["Rapide", [S]],
    ["Vantage", [C, V]],
    ["DB", [C, V]],
    ["Vanquish", [C, V]],
  ],
  Audi: [
    ["A4 allroad", [W]],
    ["allroad", [W]],
    ["A3 Sportback", [H]],
    ["A3", [S, V]],
    ["S3", [S]],
    ["RS 3", [S]],
    ["A4", [S]],
    ["S4", [S]],
    ["A5", [C, V, H]],
    ["S5", [C, V, H]],
    ["RS 5", [C, H]],
    ["A6", [S]],
    ["S6", [S]],
    ["RS 6", [W]],
    ["A7", [H]],
    ["S7", [H]],
    ["RS 7", [H]],
    ["A8", [S]],
    ["S8", [S]],
    ["TT", [C, V]],
    ["R8", [C, V]],
    ["e-tron GT", [S]],
    ["RS e-tron GT", [S]],
  ],
  BMW: [
    [/ActiveHybrid|Alpina B8/i, [S]],
    [/gran coupe/i, [S]],
    [/gran turismo|\bGT\b/i, [H]],
    [/^(M?2\d\d|M2)/i, [C, V]],
    [/^(M?3\d\d|M3|3 Series)/i, [S, W]],
    [/^(M?4\d\d|M4|4 Series)/i, [C, V]],
    [/^(M?5\d\d|M5|5 Series)/i, [S]],
    [/^(M?6\d\d|M6|6 Series)/i, [C, V]],
    [/^(M?7\d\d|M7|7 Series|Alpina B7)/i, [S]],
    [/^(M?8\d\d|M8|8 Series)/i, [C, V]],
    [/^1\d\d|^1 Series/i, [C, V]],
    [/^Z4/i, [V]],
    [/^i3/i, [H]],
    [/^i4/i, [S]],
    [/^i5/i, [S]],
    [/^i7/i, [S]],
    [/^i8/i, [C, V]],
    [/^(X|iX|XM)/i, [SUV]],
  ],
  Bentley: [
    ["Bentayga", [SUV]],
    ["Continental", [C, V]],
    ["Flying Spur", [S]],
    ["Mulsanne", [S]],
  ],
  Buick: [
    ["Regal TourX", [W]],
    ["Regal Sportback", [H]],
    ["Regal", [S]],
    ["LaCrosse", [S]],
    ["Verano", [S]],
    ["Cascada", [V]],
    ["Lucerne", [S]],
    ["Terraza", [MINIVAN]],
  ],
  Cadillac: [
    ["CTS", [S, C, W]],
    ["ATS", [S, C]],
    ["CT4", [S]],
    ["CT5", [S]],
    ["CT6", [S]],
    ["XTS", [S]],
    ["ELR", [C]],
    ["DTS", [S]],
    ["STS", [S]],
    ["XLR", [V]],
    ["Escalade EXT", [PICKUP]],
  ],
  Chevrolet: [
    ["Onix", [S, H]],
    ["Caprice", [S]],
    ["Bolt EUV", [SUV]],
    ["Bolt", [H]],
    ["Malibu", [S]],
    ["Impala", [S]],
    ["Cruze", [S, H]],
    ["Sonic", [S, H]],
    ["Spark", [H]],
    ["Volt", [H]],
    ["Camaro", [C, V]],
    ["Corvette", [C, V]],
    ["SS", [S]],
    ["Aveo", [S, H]],
    ["Cobalt", [S, C]],
    ["HHR", [W]],
    ["Uplander", [MINIVAN]],
    ["Avalanche", [PICKUP]],
  ],
  Chrysler: [
    ["Town", [MINIVAN]],
    ["Pacifica", [MINIVAN]],
    ["Voyager", [MINIVAN]],
    ["Aspen", [SUV]],
    ["300", [S]],
    ["200", [S, V]],
    ["Sebring", [S, V]],
    ["PT Cruiser", [W, V]],
    ["Crossfire", [C, V]],
  ],
  Dodge: [
    ["Grand Caravan", [MINIVAN]],
    ["Caravan", [MINIVAN]],
    ["Journey", [SUV]],
    ["Durango", [SUV]],
    ["Nitro", [SUV]],
    ["Charger", [S]],
    ["Challenger", [C]],
    ["Dart", [S]],
    ["Avenger", [S]],
    ["Viper", [C, V]],
    ["Caliber", [H]],
    ["Neon", [S]],
    ["Magnum", [W]],
    ["Ram", [PICKUP]],
    ["Dakota", [PICKUP]],
  ],
  Ferrari: [
    ["Purosangue", [SUV]],
    ["Portofino", [V]],
    ["California", [V]],
    ["Roma", [C, V]],
    ["GTC4", [W]],
    ["FF", [W]],
    [/./, [C, V]],
  ],
  Fiat: [
    ["500X", [SUV]],
    ["500L", [H]],
    ["500", [H, V]],
    ["124", [V]],
  ],
  Ford: [
    ["Mustang Mach-E", [SUV]],
    ["Mustang", [C, V]],
    ["Fusion", [S]],
    ["Focus", [S, H]],
    ["Fiesta", [S, H]],
    ["Taurus X", [SUV]],
    ["Taurus", [S]],
    ["C-Max", [H]],
    ["GT", [C]],
    ["Crown Victoria", [S]],
    ["Five Hundred", [S]],
    ["Freestar", [MINIVAN]],
    ["Flex", [SUV]],
    ["F-150 Lightning", [PICKUP]],
  ],
  Genesis: [
    ["G70", [S, W]],
    ["G80", [S]],
    ["G90", [S]],
    ["Electrified G80", [S]],
    ["GV", [SUV]],
  ],
  GMC: [
    ["Hummer EV Pickup", [PICKUP]],
    ["Hummer EV SUV", [SUV]],
  ],
  Honda: [
    ["Civic", [S, C, H]],
    ["Accord Crosstour", [H]],
    ["Accord", [S, C]],
    ["Insight", [S]],
    ["Clarity", [S]],
    ["Fit", [H]],
    ["CR-Z", [H]],
    ["Prelude", [C]],
    ["S2000", [V]],
    ["Ridgeline", [PICKUP]],
    ["Odyssey", [MINIVAN]],
    ["Element", [SUV]],
  ],
  Hummer: [],
  Hyundai: [
    ["Venue", [SUV]],
    ["Santa Cruz", [PICKUP]],
    ["Elantra GT", [H]],
    ["Elantra Coupe", [C]],
    ["Elantra Touring", [W]],
    ["Elantra", [S]],
    ["Sonata", [S]],
    ["Accent", [S, H]],
    ["Veloster", [H]],
    ["Ioniq 6", [S]],
    ["Ioniq 5", [SUV]],
    ["Ioniq", [H]],
    ["Genesis Coupe", [C]],
    ["Genesis", [S]],
    ["Azera", [S]],
    ["Equus", [S]],
    ["Entourage", [MINIVAN]],
  ],
  Infiniti: [
    [/^QX/i, [SUV]],
    ["Q50", [S]],
    ["Q60", [C, V]],
    ["Q70", [S]],
    ["Q40", [S]],
    ["G37", [S, C, V]],
    ["G35", [S, C]],
    ["G25", [S]],
    ["M37", [S]],
    ["M56", [S]],
    ["M35", [S]],
    ["M45", [S]],
  ],
  Jaguar: [
    ["XE", [S]],
    ["XF", [S, W]],
    ["XJ", [S]],
    ["F-Type", [C, V]],
    ["XK", [C, V]],
    ["F-Pace", [SUV]],
    ["E-Pace", [SUV]],
    ["I-Pace", [SUV]],
  ],
  Jeep: [
    [
      /^(Grand )?Cherokee|Compass|Patriot|Renegade|Wagoneer|Commander|Liberty/i,
      [SUV],
    ],
    ["Gladiator", [PICKUP]],
    ["Wrangler", [SUV]],
    ["Comanche", [PICKUP]],
  ],
  Kia: [
    ["Rondo", [W]],
    ["Forte5", [H]],
    ["Forte Koup", [C]],
    ["Forte", [S]],
    ["K5", [S]],
    ["Optima", [S]],
    ["Stinger", [S, H]],
    ["Rio", [S, H]],
    ["Cadenza", [S]],
    ["K900", [S]],
    ["Soul", [H]],
    ["Niro", [H, SUV]],
    ["Sedona", [MINIVAN]],
    ["Carnival", [MINIVAN]],
    ["EV6", [SUV]],
    ["EV9", [SUV]],
  ],
  Lamborghini: [
    ["Urus", [SUV]],
    [/./, [C, V]],
  ],
  "Land Rover": [],
  Lexus: [
    ["UX", [SUV]],
    ["IS", [S, V]],
    ["ES", [S]],
    ["GS", [S]],
    ["LS", [S]],
    ["RC", [C]],
    ["LC", [C, V]],
    ["CT", [H]],
    ["HS", [S]],
    ["SC", [V]],
    ["LFA", [C]],
  ],
  Lincoln: [
    ["MKZ", [S]],
    ["Continental", [S]],
    ["MKS", [S]],
    ["Town Car", [S]],
    ["Mark LT", [PICKUP]],
  ],
  Maserati: [
    ["Levante", [SUV]],
    ["Grecale", [SUV]],
    ["Ghibli", [S]],
    ["Quattroporte", [S]],
    ["GranCabrio", [V]],
    ["GranTurismo", [C, V]],
    ["MC20", [C, V]],
  ],
  Mazda: [
    [/^CX/i, [SUV]],
    ["Mazdaspeed3", [H]],
    ["Mazdaspeed6", [S]],
    ["Mazda3", [S, H]],
    ["3", [S, H]],
    ["Mazda6", [S, W]],
    ["6", [S, W]],
    ["Mazda2", [H]],
    ["2", [H]],
    ["MX-5", [V]],
    ["RX-8", [C]],
    ["Mazda5", [MINIVAN]],
    ["5", [MINIVAN]],
    ["MX-30", [SUV]],
  ],
  McLaren: [[/./, [C, V]]],
  "Mercedes-Benz": [
    ["B-Class", [H]],
    ["Metris", []],
    ["Sprinter", []],
    ["A-Class", [S, H]],
    ["C-Class", [S, C, V, W]],
    ["E-Class", [S, C, V, W]],
    ["S-Class", [S, C, V]],
    ["CLA", [S]],
    ["CLS", [S]],
    ["CLK", [C, V]],
    ["SLK", [V]],
    ["SLC", [V]],
    ["SLS", [C, V]],
    ["SLR", [C, V]],
    ["SL", [V]],
    ["AMG GT", [C, V, S]],
    ["EQS SUV", [SUV]],
    ["EQS", [S]],
    ["EQE SUV", [SUV]],
    ["EQE", [S]],
    ["Maybach S", [S]],
    ["G-Class", [SUV]],
    ["R-Class", [MINIVAN]],
  ],
  Mercury: [
    ["Milan", [S]],
    ["Grand Marquis", [S]],
    ["Sable", [S]],
    ["Montego", [S]],
    ["Monterey", [MINIVAN]],
  ],
  Mini: [
    ["Countryman", [SUV]],
    ["Paceman", [H]],
    ["Clubman", [W, H]],
    ["Coupe", [C]],
    ["Roadster", [V]],
    ["Convertible", [V]],
    [/./, [H, V]],
  ],
  Mitsubishi: [
    ["Eclipse Cross", [SUV]],
    ["Eclipse", [C, V]],
    ["Mirage G4", [S]],
    ["Mirage", [H]],
    ["Lancer", [S, H]],
    ["i-MiEV", [H]],
    ["Galant", [S]],
    ["Raider", [PICKUP]],
  ],
  Nissan: [
    ["Ariya", [SUV]],
    ["Kicks", [SUV]],
    ["Nissan Z", [C]],
    ["NV", []],
    ["Altima", [S, C]],
    ["Sentra", [S]],
    ["Versa Note", [H]],
    ["Versa", [S, H]],
    ["Maxima", [S]],
    ["Leaf", [H]],
    ["370Z", [C, V]],
    ["350Z", [C, V]],
    ["Z", [C]],
    ["GT-R", [C]],
    ["Cube", [W]],
    ["Quest", [MINIVAN]],
  ],
  Polestar: [
    ["Polestar 1", [C]],
    ["Polestar 2", [S, H]],
    ["Polestar 3", [SUV]],
    ["Polestar 4", [SUV]],
    ["1", [C]],
    ["2", [S, H]],
    ["3", [SUV]],
    ["4", [SUV]],
  ],
  Pontiac: [
    ["G6", [S, C, V]],
    ["G8", [S]],
    ["G5", [C]],
    ["Solstice", [V]],
    ["Vibe", [W, H]],
    ["Grand Prix", [S]],
    ["Grand Am", [S, C]],
    ["Montana", [MINIVAN]],
    ["G3", [H]],
  ],
  Porsche: [
    ["Macan", [SUV]],
    ["Cayenne", [SUV]],
    [/boxster|spyder/i, [V]],
    [/cayman/i, [C]],
    [/^911/, [C, V]],
    ["Panamera", [S, H, W]],
    ["Taycan", [S, W]],
    ["918", [V]],
    ["Carrera GT", [V]],
  ],
  Ram: [
    ["ProMaster", []],
    ["C/V", [MINIVAN]],
    ["Dakota", [PICKUP]],
  ],
  Rivian: [
    ["R1T", [PICKUP]],
    ["R1S", [SUV]],
    ["R2", [SUV]],
  ],
  "Rolls-Royce": [
    ["Cullinan", [SUV]],
    ["Ghost", [S]],
    ["Phantom", [S]],
    ["Wraith", [C]],
    ["Dawn", [V]],
    ["Spectre", [C]],
  ],
  Saab: [
    ["9-3", [S, V, W]],
    ["9-5", [S, W]],
    ["9-2X", [W]],
    ["9-7X", [SUV]],
  ],
  Saturn: [
    ["Aura", [S]],
    ["Ion", [S, C]],
    ["Sky", [V]],
    ["Astra", [H]],
    ["Relay", [MINIVAN]],
    ["Vue", [SUV]],
    ["Outlook", [SUV]],
  ],
  Scion: [
    ["tC", [C]],
    ["xB", [W]],
    ["xD", [H]],
    ["iA", [S]],
    ["iM", [H]],
    ["FR-S", [C]],
    ["iQ", [H]],
  ],
  Subaru: [
    ["Impreza", [S, H]],
    ["WRX", [S]],
    ["Legacy", [S]],
    ["BRZ", [C]],
    ["Outback", [W, SUV]],
    ["XV Crosstrek", [SUV]],
    ["Crosstrek", [SUV]],
    ["Baja", [PICKUP]],
  ],
  Tesla: [
    ["Model 3", [S]],
    ["Model S", [S, H]],
    ["Model X", [SUV]],
    ["Model Y", [SUV]],
    ["Cybertruck", [PICKUP]],
    ["Roadster", [V]],
  ],
  Toyota: [
    [/^Scion (FR-S|tC)/i, [C]],
    ["Scion iA", [S]],
    ["Scion iM", [H]],
    ["Scion xB", [W]],
    ["Scion xD", [H]],
    ["Corolla Cross", [SUV]],
    ["Corolla Hatchback", [H]],
    ["Corolla iM", [H]],
    ["GR Corolla", [H]],
    ["Corolla", [S, H]],
    ["Camry", [S]],
    ["Avalon", [S]],
    ["Prius v", [W]],
    ["Prius", [H]],
    ["Yaris", [S, H]],
    ["GR86", [C]],
    ["86", [C]],
    ["GR Supra", [C]],
    ["Supra", [C]],
    ["Mirai", [S]],
    ["Crown", [S]],
    ["C-HR", [SUV]],
    ["Venza", [SUV]],
    ["Sienna", [MINIVAN]],
    ["Matrix", [W, H]],
    ["Solara", [C, V]],
    ["Tacoma", [PICKUP]],
    ["Tundra", [PICKUP]],
  ],
  Volkswagen: [
    ["ID. Buzz", [MINIVAN]],
    ["Routan", [MINIVAN]],
    ["Jetta SportWagen", [W]],
    ["Jetta", [S]],
    ["Passat", [S, W]],
    ["Arteon", [S, H]],
    ["Golf SportWagen", [W]],
    ["Golf Alltrack", [W]],
    ["e-Golf", [H]],
    ["Golf", [H]],
    ["GTI", [H]],
    ["Beetle", [H, V]],
    ["CC", [S]],
    ["Eos", [V]],
    ["Rabbit", [H]],
  ],
  Volvo: [
    ["S60", [S]],
    ["S90", [S]],
    ["S80", [S]],
    ["S40", [S]],
    ["V60", [W]],
    ["V90", [W]],
    ["V70", [W]],
    ["V50", [W]],
    ["C30", [H]],
    ["C70", [C, V]],
    ["C40", [SUV]],
    ["EX", [SUV]],
    ["XC", [SUV]],
  ],
};

/** Big vans (cargo and passenger), which aren't any of the 8 types. */
const VAN =
  /transit|e-series|econoline|^express|savana|promaster|sprinter|metris|^nv\d|city express|chassis|cutaway|stripped|cargo van|passenger van/i;

/**
 * Pickups by name. NHTSA's "truck" list also holds semis, cargo vans and even some SUVs and
 * minivans, so only these count as pickups.
 */
const PICKUP_NAME =
  /^((Ram )?(1500|2500|3500)|F-(150|250|350|450)|Ranger|Maverick|Colorado|Silverado|Canyon|Sierra|Hummer EV Pickup|Ridgeline|Santa Cruz|Gladiator|Frontier|Titan|Dakota|Tacoma|Tundra|R1T|Cybertruck|Avalanche|Escalade EXT|Mark LT|Baja|Raider|Comanche|S-10|(Explorer )?Sport Trac|Equator|SSR|H3T)\b/i;

/** Names that say their own type, like a "Classic Sedan", for cars the table doesn't list. */
const NAMED_TYPES: readonly Rule[] = [
  [/sedan/i, [S]],
  [/coupe/i, [C]],
  [/hatchback/i, [H]],
  [/convertible|cabriolet|roadster|spider|spyder/i, [V]],
  [/wagon/i, [W]],
];

/** Makes that have sold pickups or SUVs; the car types and minivans come from the table. */
const PICKUP_MAKES = [
  "Chevrolet",
  "Dodge",
  "Ford",
  "GMC",
  "Honda",
  "Hummer",
  "Hyundai",
  "Jeep",
  "Nissan",
  "Ram",
  "Rivian",
  "Tesla",
  "Toyota",
];
const NO_SUV_MAKES = ["McLaren", "Scion"];

/** "CR-V", "cr v" and "CRV" all match; accents are dropped ("Huracán" = "Huracan"). */
export function simplifyName(name: string): string {
  return name
    .normalize("NFD")
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "");
}

function matches(rule: Rule[0], model: string): boolean {
  return typeof rule === "string"
    ? simplifyName(model).startsWith(simplifyName(rule))
    : rule.test(model.trim());
}

/**
 * The body types a model comes in: from the table when it knows the model, then pickups by
 * name, then NHTSA's SUV/van list as SUVs, then a car whose name says its type. Big vans,
 * semis and cars the table doesn't know come back empty, so they aren't shown under the
 * wrong type.
 */
export function typesOfModel(
  make: string,
  model: string,
  categories: ReadonlySet<NhtsaCategory> | undefined,
): BodyType[] {
  const rule = RULES[make]?.find(([pattern]) => matches(pattern, model));
  if (rule) return rule[1];
  if (VAN.test(model.trim())) return [];
  if (PICKUP_NAME.test(model.trim())) return [PICKUP];
  if (categories?.has("mpv")) return [SUV];
  if (categories?.has("car"))
    return NAMED_TYPES.find(([pattern]) => matches(pattern, model))?.[1] ?? [];
  return [];
}

/** The makes that have sold a body type, for narrowing the Make list. */
export function makesFor(type: BodyType): string[] {
  if (type === "pickup")
    return POPULAR_MAKES.filter(
      (make) =>
        PICKUP_MAKES.includes(make) ||
        RULES[make]?.some(([, types]) => types.includes("pickup")),
    );
  if (type === "suv")
    return POPULAR_MAKES.filter((make) => !NO_SUV_MAKES.includes(make));
  return POPULAR_MAKES.filter((make) =>
    RULES[make]?.some(([, types]) => types.includes(type)),
  );
}

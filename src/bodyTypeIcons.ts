import type { BodyType } from "./bodyTypes";

/**
 * A flat side view of each body type, facing right: the body outline, its windows,
 * and where the two wheels sit. Drawn for CarPick, so no outside images are needed.
 */
interface CarShape {
  body: string;
  windows: string[];
  wheels: [number, number];
}

const SHAPES: Record<BodyType, CarShape> = {
  pickup: {
    body: "4,46 4,32 10,28 28,26 36,12 66,12 70,26 116,26 116,46",
    windows: ["38,15 52,15 52,25 31,25", "55,15 64,15 67,25 55,25"],
    wheels: [26, 94],
  },
  suv: {
    body: "6,46 6,30 12,26 28,24 38,10 100,10 108,22 112,24 114,46",
    windows: [
      "41,13 62,13 62,23 32,23",
      "66,13 84,13 84,23 66,23",
      "88,13 99,13 104,23 88,23",
    ],
    wheels: [30, 92],
  },
  convertible: {
    body: "6,46 6,35 16,31 40,30 48,21 51,21 46,30 96,30 114,33 116,38 116,46",
    windows: [],
    wheels: [30, 92],
  },
  coupe: {
    body: "6,46 6,35 16,31 38,29 52,18 74,18 98,30 114,33 116,38 116,46",
    windows: ["54,21 72,21 92,29 43,29"],
    wheels: [30, 92],
  },
  hatchback: {
    body: "10,46 10,34 18,30 34,28 46,15 86,15 96,24 100,30 102,46",
    windows: ["48,18 64,18 64,27 38,27", "68,18 84,18 92,27 68,27"],
    wheels: [28, 84],
  },
  sedan: {
    body: "6,46 6,34 14,30 34,28 46,16 80,16 94,28 112,31 116,36 116,46",
    windows: ["48,19 62,19 62,27 39,27", "66,19 79,19 89,27 66,27"],
    wheels: [30, 92],
  },
  wagon: {
    body: "6,46 6,34 14,30 32,28 44,15 104,15 110,26 114,30 116,46",
    windows: [
      "47,18 64,18 64,27 37,27",
      "68,18 84,18 84,27 68,27",
      "88,18 102,18 106,27 88,27",
    ],
    wheels: [30, 94],
  },
  minivan: {
    body: "6,46 6,32 14,28 26,26 44,10 108,10 112,16 114,46",
    windows: [
      "47,13 64,13 64,24 34,24",
      "68,13 86,13 86,24 68,24",
      "90,13 106,13 108,24 90,24",
    ],
    wheels: [30, 92],
  },
};

/** The picture for a type's tile. Built from the fixed shapes above, never from user text. */
export function bodyTypeIcon(type: BodyType): SVGSVGElement {
  const { body, windows, wheels } = SHAPES[type];
  const svgNs = "http://www.w3.org/2000/svg";
  const svg = document.createElementNS(svgNs, "svg");
  svg.setAttribute("viewBox", "0 0 120 60");
  svg.setAttribute("class", "type-icon");
  svg.setAttribute("aria-hidden", "true");
  const shape = (tag: string, attributes: Record<string, string>) => {
    const element = document.createElementNS(svgNs, tag);
    for (const [name, value] of Object.entries(attributes))
      element.setAttribute(name, value);
    svg.append(element);
  };
  shape("polygon", { points: body, class: "type-icon-body" });
  for (const points of windows)
    shape("polygon", { points, class: "type-icon-window" });
  for (const x of wheels) {
    shape("circle", {
      cx: String(x),
      cy: "46",
      r: "9",
      class: "type-icon-tire",
    });
    shape("circle", {
      cx: String(x),
      cy: "46",
      r: "3.5",
      class: "type-icon-hub",
    });
  }
  return svg;
}

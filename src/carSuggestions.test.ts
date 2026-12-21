import { describe, expect, it } from "vitest";
import { BODY_TYPES } from "./bodyTypes";
import { POPULAR_MAKES } from "./carMakes";
import {
  CAR_CATALOG,
  suggestCars,
  SUGGESTION_COUNT,
  typicalMileage,
  typicalPrice,
} from "./carSuggestions";
import type { QuizAnswers } from "./chooser";

/** Finish line answers. */
const highwaySnow: QuizAnswers = {
  budget: { min: 15000, max: 25000 },
  yearlyMiles: "high",
  roads: "highway",
  snow: true,
  priority: "running",
};

describe("suggestCars", () => {
  it("suggests 5 cars with AWD whose typical price is $15k–$25k for highway snow driving", () => {
    const { suggestions, notes } = suggestCars(highwaySnow);
    expect(suggestions).toHaveLength(SUGGESTION_COUNT);
    expect(notes).toEqual([]);
    for (const { car, reason } of suggestions) {
      expect(car.grip).not.toBe("none");
      const typical = (car.price[0] + car.price[1]) / 2;
      expect(typical).toBeGreaterThanOrEqual(15000);
      expect(typical).toBeLessThanOrEqual(25000);
      // In snow, AWD on every version wins over AWD as an option.
      expect(car.grip).toBe("standard");
      expect(reason).toMatch(/^AWD,/);
    }
  });

  it("puts the best highway MPG first when fuel matters most", () => {
    const mpgs = suggestCars(highwaySnow).suggestions.map(
      ({ car }) => car.highwayMpg,
    );
    expect(mpgs[0]).toBe(Math.max(...mpgs));
  });

  it("writes a reason with drive, MPG and the usual price", () => {
    const impreza = suggestCars(highwaySnow).suggestions.find(
      ({ car }) => car.model === "Impreza",
    );
    expect(impreza?.reason).toBe(
      "AWD, 36 mpg highway, usually $15,000–$21,000 used (2018–2022)",
    );
  });

  it("lets front-wheel-drive sedans in without snow", () => {
    const { suggestions } = suggestCars({ ...highwaySnow, snow: false });
    expect(suggestions.some(({ car }) => car.grip === "none")).toBe(true);
    expect(suggestions.map(({ car }) => car.model)).toContain("Camry Hybrid");
  });

  it("fills in with the closest prices, and says so, when few cars fit the budget", () => {
    const { suggestions, notes } = suggestCars({
      ...highwaySnow,
      budget: { max: 8000 },
    });
    expect(suggestions).toHaveLength(SUGGESTION_COUNT);
    expect(notes[0]).toMatch(/^None of the cars CarPick knows/);
  });

  it("suggests cars that usually sell for $200k–$300k for that budget", () => {
    const { suggestions, notes } = suggestCars({
      ...highwaySnow,
      budget: { min: 200000, max: 300000 },
      snow: false,
    });
    expect(notes).toEqual([]);
    for (const { car } of suggestions) {
      const typical = (car.price[0] + car.price[1]) / 2;
      expect(typical).toBeGreaterThanOrEqual(200000);
      expect(typical).toBeLessThanOrEqual(300000);
    }
  });

  it.each([
    [0, 20000],
    [20000, 40000],
    [40000, 60000],
    [60000, 80000],
    [80000, 120000],
    [120000, 200000],
    [200000, 300000],
    [300000, 500000],
  ])("has 5 real matches from $%i to $%i, with or without snow", (min, max) => {
    for (const snow of [true, false])
      expect(
        suggestCars({ ...highwaySnow, budget: { min, max }, snow }).notes,
      ).toEqual([]);
  });

  it("covers every body type", () => {
    for (const type of BODY_TYPES)
      expect(CAR_CATALOG.some((car) => car.type === type)).toBe(true);
  });

  it("only lists makes Add a car can pick", () => {
    for (const car of CAR_CATALOG) expect(POPULAR_MAKES).toContain(car.make);
  });
});

describe("filling in Add a car", () => {
  const impreza = CAR_CATALOG.find((car) => car.model === "Impreza")!;

  it("starts from the middle of the usual price", () => {
    expect(typicalPrice(impreza)).toBe(18000);
  });

  it("guesses about 12,000 miles a year, and never less than 5,000", () => {
    expect(typicalMileage(2022, 2026)).toBe(48000);
    expect(typicalMileage(2026, 2026)).toBe(5000);
  });
});

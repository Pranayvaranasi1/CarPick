import { describe, expect, it } from "vitest";
import type { NhtsaCategory } from "./bodyTypes";
import { makesFor, typesOfModel } from "./modelTypes";

const as = (...categories: NhtsaCategory[]) => new Set(categories);

describe("typesOfModel", () => {
  it("splits NHTSA's cars into sedans, coupes, hatchbacks, convertibles and wagons", () => {
    expect(typesOfModel("Audi", "A4", as("car"))).toEqual(["sedan"]);
    expect(typesOfModel("Audi", "A4 allroad", as("car"))).toEqual(["wagon"]);
    expect(typesOfModel("Porsche", "911", as("car"))).toEqual([
      "coupe",
      "convertible",
    ]);
    expect(typesOfModel("Porsche", "718 Boxster", as("car"))).toEqual([
      "convertible",
    ]);
    expect(typesOfModel("BMW", "330i", as("car"))).toContain("sedan");
    expect(typesOfModel("BMW", "M440i", as("car"))).toContain("coupe");
    expect(typesOfModel("Toyota", "Prius", as("car"))).toEqual(["hatchback"]);
  });

  it("tells minivans from SUVs, and keeps big vans out of both", () => {
    expect(typesOfModel("Honda", "Odyssey", as("mpv"))).toEqual(["minivan"]);
    expect(typesOfModel("Honda", "Pilot", as("mpv"))).toEqual(["suv"]);
    expect(typesOfModel("Ford", "Transit Connect", as("mpv"))).toEqual([]);
    expect(
      typesOfModel("Mercedes-Benz", "Sprinter", as("mpv", "truck")),
    ).toEqual([]);
  });

  it("finds pickups from NHTSA's truck list, and fixes the ones it files elsewhere", () => {
    expect(typesOfModel("Ford", "F-150", as("truck"))).toEqual(["pickup"]);
    expect(typesOfModel("Honda", "Ridgeline", as("mpv"))).toEqual(["pickup"]);
    expect(typesOfModel("Jeep", "Wrangler", as("truck", "mpv"))).toEqual([
      "suv",
    ]);
  });

  it("checks longer names first, so a Corolla Cross isn't a sedan", () => {
    expect(typesOfModel("Toyota", "Corolla Cross", as("mpv"))).toEqual(["suv"]);
    expect(typesOfModel("Ford", "Mustang Mach-E", as("mpv"))).toEqual(["suv"]);
  });

  it("keeps semis, cargo vans and SUVs NHTSA files as trucks out of pickups", () => {
    expect(typesOfModel("Volvo", "VNL", as("truck"))).toEqual([]);
    expect(typesOfModel("Tesla", "Semi", as("truck"))).toEqual([]);
    expect(typesOfModel("Ram", "Cargo Van", as("truck"))).toEqual([]);
    expect(typesOfModel("Dodge", "Grand Caravan", as("truck"))).toEqual([
      "minivan",
    ]);
    expect(typesOfModel("Jeep", "Grand Cherokee", as("truck"))).toEqual([
      "suv",
    ]);
    expect(typesOfModel("Ram", "2500", as("truck"))).toEqual(["pickup"]);
    expect(typesOfModel("Chevrolet", "Silverado HD", as("truck"))).toEqual([
      "pickup",
    ]);
  });

  it("reads the type from a car's own name when the table doesn't know it", () => {
    expect(typesOfModel("Ford", "Classic Sedan", as("car"))).toEqual(["sedan"]);
  });

  it("leaves a car it doesn't know out, rather than guessing", () => {
    expect(typesOfModel("Honda", "Mystery", as("car"))).toEqual([]);
  });
});

describe("makesFor", () => {
  it("lists only makes that sell pickups, so Audi isn't one", () => {
    const pickups = makesFor("pickup");
    expect(pickups).toEqual(
      expect.arrayContaining(["Ford", "Toyota", "Ram", "Rivian"]),
    );
    expect(pickups).not.toContain("Audi");
    expect(pickups).not.toContain("Porsche");
  });

  it("gives every one of the 8 types some makes", () => {
    for (const type of [
      "pickup",
      "suv",
      "convertible",
      "coupe",
      "hatchback",
      "sedan",
      "wagon",
      "minivan",
    ] as const)
      expect(makesFor(type).length).toBeGreaterThan(2);
  });

  it("keeps makes out of types they don't sell", () => {
    expect(makesFor("minivan")).not.toContain("BMW");
    expect(makesFor("sedan")).not.toContain("Jeep");
    expect(makesFor("suv")).not.toContain("McLaren");
  });
});

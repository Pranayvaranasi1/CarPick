import { describe, expect, it } from "vitest";
import { closestModel } from "./carPicker";

describe("closestModel", () => {
  it("finds the model NHTSA lists under a slightly different name", () => {
    expect(closestModel("CR-V", ["Civic", "CR-V"])).toBe("CR-V");
    expect(closestModel("Silverado", ["Colorado", "Silverado 1500"])).toBe(
      "Silverado 1500",
    );
    expect(closestModel("CT5-V Blackwing", ["CT4", "CT5"])).toBe("CT5");
    expect(closestModel("Huracán", ["Huracan", "Urus"])).toBe("Huracan");
    expect(closestModel("3 Series", ["228i", "330e", "330i", "430i"])).toBe(
      "330e",
    );
  });

  it("gives up rather than picking the wrong car", () => {
    expect(closestModel("Mazda3", ["CX-3", "CX-30", "MX-30"])).toBeUndefined();
    expect(closestModel("Z", ["Altima", "Rogue"])).toBeUndefined();
  });
});

import { describe, expect, it } from "vitest";
import { modelPhotoUrl } from "./modelPhotos";

describe("modelPhotoUrl", () => {
  it("has a picture for the Tesla Cybertruck, however it's capitalized", () => {
    expect(modelPhotoUrl("Tesla", "Cybertruck")).toMatch(
      /cars\/cybertruck\.svg$/,
    );
    expect(modelPhotoUrl("TESLA", " cybertruck ")).toMatch(
      /cars\/cybertruck\.svg$/,
    );
  });

  it("has no picture for other models", () => {
    expect(modelPhotoUrl("Tesla", "Model 3")).toBeUndefined();
    expect(modelPhotoUrl("Honda", "Civic")).toBeUndefined();
  });
});

import { describe, expect, it } from "vitest";
import { isBodyType } from "./bodyTypes";

describe("body types", () => {
  it("only accepts types from the list", () => {
    expect(isBodyType("suv")).toBe(true);
    expect(isBodyType("spaceship")).toBe(false);
    expect(isBodyType(undefined)).toBe(false);
  });
});

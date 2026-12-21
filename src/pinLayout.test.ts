import { describe, expect, it } from "vitest";
import { withLocation } from "./carLocation";
import { Listing } from "./listing";
import { stackPositions } from "./pinLayout";

const lafayette = { label: "Lafayette, IN", lat: 40.4167022, lon: -86.8752869 };
const chicago = { label: "Chicago, IL", lat: 41.8755616, lon: -87.6244212 };

function carAt(id: string, location?: typeof lafayette): Listing {
  return withLocation(
    new Listing(id, "Honda", "Civic", 2018, 13500, 62000),
    location,
  );
}

describe("stackPositions", () => {
  it("stacks cars saved in the same city instead of drawing them on top of each other", () => {
    const positions = stackPositions([
      carAt("a", lafayette),
      carAt("b", chicago),
      carAt("c", lafayette),
      carAt("d", { ...lafayette, label: "47901" }),
    ]);
    expect(positions).toEqual(
      new Map([
        ["a", 0],
        ["b", 0],
        ["c", 1],
        ["d", 2],
      ]),
    );
  });

  it("skips cars without a location", () => {
    expect(stackPositions([carAt("a"), carAt("b", chicago)])).toEqual(
      new Map([["b", 0]]),
    );
  });
});

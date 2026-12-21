import { describe, expect, it } from "vitest";
import type { CarSpecs } from "./carSpecs";
import {
  modelYearsProblem,
  newerYearGains,
  versionKey,
  versionKeys,
  versionTimeline,
  type ModelYear,
} from "./modelYears";

function camry(overrides: Partial<CarSpecs>): CarSpecs {
  return {
    id: 1,
    engine: "4 cyl, 2.5 L",
    transmission: "Automatic (6-speed)",
    drive: "Front-Wheel Drive",
    fuel: "Regular Gasoline",
    cityMpg: 25,
    highwayMpg: 35,
    combinedMpg: 28,
    annualFuelCost: 1500,
    isElectric: false,
    vehicleClass: "Midsize Cars",
    ...overrides,
  };
}

const four = camry({});
const v6 = camry({ engine: "6 cyl, 3.5 L", combinedMpg: 25 });
const newFour = camry({ transmission: "Automatic (8-speed)", combinedMpg: 34 });
const newV6 = camry({
  engine: "6 cyl, 3.5 L",
  transmission: "Automatic (8-speed)",
  combinedMpg: 26,
});
const awd = camry({
  drive: "All-Wheel Drive",
  transmission: "Automatic (8-speed)",
  combinedMpg: 29,
});
const five = { low: 5, high: 5 };

/** A made-up Camry history shaped like the real one: new 8-speed and better MPG in 2018, AWD in 2020. */
const years: ModelYear[] = [
  { year: 2015, specs: [four, v6], stars: five },
  { year: 2016, specs: [four, v6], stars: five },
  { year: 2017, specs: [four, v6], stars: five },
  { year: 2018, specs: [newFour, newV6], stars: five },
  { year: 2019, specs: [newFour, newV6], stars: five },
  { year: 2020, specs: [newFour, newV6, awd], stars: five },
  { year: 2021, specs: [newFour, newV6, awd], stars: five },
  { year: 2022, specs: [newFour, newV6, awd], stars: { low: 4, high: 5 } },
];

describe("model years", () => {
  it("groups versions by engine and drive, most common first", () => {
    expect(versionKey(four)).toBe("4 cyl, 2.5 L · FWD");
    expect(versionKeys(years)).toEqual([
      "4 cyl, 2.5 L · FWD",
      "6 cyl, 3.5 L · FWD",
      "4 cyl, 2.5 L · AWD",
    ]);
  });

  it("marks 2018 for the 4-cylinder: an 8-speed and +6 mpg", () => {
    const timeline = versionTimeline(years, "4 cyl, 2.5 L · FWD");
    expect(timeline.find((y) => y.year === 2018)!.changes).toEqual([
      "New transmission: Automatic (8-speed) (was Automatic (6-speed))",
      "+6 mpg combined (28 → 34)",
    ]);
    expect(timeline.find((y) => y.year === 2017)!.changes).toEqual([]);
  });

  it("shows the V6's own changes: the 8-speed, but too little MPG change to count", () => {
    const timeline = versionTimeline(years, "6 cyl, 3.5 L · FWD");
    expect(timeline.find((y) => y.year === 2018)!.changes).toEqual([
      "New transmission: Automatic (8-speed) (was Automatic (6-speed))",
    ]);
  });

  it("says when a version first appears, and when the crash rating changes", () => {
    const awdYears = versionTimeline(years, "4 cyl, 2.5 L · AWD");
    expect(awdYears.find((y) => y.year === 2020)!.changes).toEqual([
      "First year for this version",
    ]);
    expect(awdYears.find((y) => y.year === 2022)!.changes).toEqual([
      "Crash rating 4–5★ (was 5★)",
    ]);
  });

  it("lists what a newer year gets compared with the car's own year", () => {
    const timeline = versionTimeline(years, "4 cyl, 2.5 L · FWD");
    expect(newerYearGains(timeline, 2017)).toEqual([
      "2018: New transmission: Automatic (8-speed) (was Automatic (6-speed))",
      "2018: +6 mpg combined (28 → 34)",
      "2022: Crash rating 4–5★ (was 5★)",
    ]);
  });

  it("says plainly when nothing changes in the newer years", () => {
    const quiet = years.map((y) => ({ ...y, stars: five }));
    const timeline = versionTimeline(quiet, "4 cyl, 2.5 L · FWD");
    expect(newerYearGains(timeline, 2019)[0]).toMatch(
      /^Nothing in the engine, transmission, MPG or crash rating changes from 2019 to 2022/,
    );
  });

  it("doesn't call a year with no data a change", () => {
    const gap = years.map((y) => (y.year === 2016 ? { ...y, specs: null } : y));
    const timeline = versionTimeline(gap, "4 cyl, 2.5 L · FWD");
    expect(timeline.find((y) => y.year === 2016)!.known).toBe(false);
    expect(timeline.find((y) => y.year === 2017)!.changes).toEqual([]);
  });
});

describe("when there's no timeline to show", () => {
  const year = (overrides: Partial<ModelYear>): ModelYear => ({
    year: 2019,
    specs: null,
    stars: null,
    ...overrides,
  });

  // Regression: with fueleconomy.gov down, Model years said it "has nothing for this model".
  it("says fueleconomy.gov couldn't be reached during an outage", () => {
    expect(
      modelYearsProblem([
        year({ year: 2018, specsUnreachable: true }),
        year({ year: 2019, specsUnreachable: true }),
      ]),
    ).toBe("Couldn't reach fueleconomy.gov. Try again later.");
  });

  it("says there's no data when fueleconomy.gov answered with none", () => {
    expect(modelYearsProblem([year({ year: 2018 }), year({})])).toBe(
      "fueleconomy.gov has nothing for this model in these years.",
    );
  });

  it("shows the timeline when any year has versions, even if another year failed", () => {
    expect(
      modelYearsProblem([
        year({ year: 2018, specsUnreachable: true }),
        year({ specs: [camry({})] }),
      ]),
    ).toBeNull();
  });
});

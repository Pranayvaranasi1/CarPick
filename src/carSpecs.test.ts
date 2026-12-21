import { describe, expect, it } from "vitest";
import {
  fetchCarSpecs,
  fetchVersions,
  matchingModels,
  specRows,
  driveShort,
  specsFromRecord,
  specsSummary,
  transmissionText,
  type CarSpecs,
  type SpecsLookup,
} from "./carSpecs";

/** Real fueleconomy.gov answers, trimmed to the fields CarPick reads. */
const CIVIC_2_0 = {
  cylinders: "4",
  displ: "2.0",
  trany: "Automatic (variable gear ratios)",
  drive: "Front-Wheel Drive",
  fuelType1: "Regular Gasoline",
  city08: "31",
  highway08: "40",
  comb08: "34",
  fuelCost08: "1750",
  VClass: "Midsize Cars",
  tCharger: "",
  sCharger: "",
  atvType: "",
  range: "0",
};
const CIVIC_1_5_TURBO = {
  ...CIVIC_2_0,
  displ: "1.5",
  tCharger: "T",
  city08: "32",
  highway08: "42",
  comb08: "36",
  fuelCost08: "1650",
};
const MODEL_3 = {
  cylinders: "",
  displ: "",
  trany: "Automatic (A1)",
  drive: "All-Wheel Drive",
  fuelType1: "Electricity",
  city08: "134",
  highway08: "126",
  comb08: "131",
  fuelCost08: "600",
  VClass: "Midsize Cars",
  atvType: "EV",
  range: "358",
};

function specs(id: number, record: object): CarSpecs {
  return specsFromRecord(id, record)!;
}

function done(...list: CarSpecs[]): SpecsLookup {
  return { status: "done", specs: list };
}

/** A stand-in for fetch that answers from a table of URL pieces to JSON bodies. */
function fakeFetch(answers: Record<string, unknown>): typeof fetch {
  return (async (input: string | URL | Request) => {
    const url = decodeURIComponent(String(input)).replace(/\+/g, " ");
    const match = Object.keys(answers).find((piece) => url.includes(piece));
    if (match === undefined) return new Response("not found", { status: 404 });
    return new Response(JSON.stringify(answers[match]));
  }) as typeof fetch;
}

describe("matchingModels", () => {
  it("matches fueleconomy.gov's split model names to NHTSA's model", () => {
    const names = [
      "Accord",
      "Civic 2Dr",
      "Civic 4Dr",
      "Civic Si 4Dr",
      "Civicx",
      "F150 Pickup 2WD",
    ];
    expect(matchingModels(names, "Civic")).toEqual([
      "Civic 2Dr",
      "Civic 4Dr",
      "Civic Si 4Dr",
    ]);
    expect(matchingModels(names, "F-150")).toEqual(["F150 Pickup 2WD"]);
    expect(matchingModels(names, "C-Class")).toEqual([]);
    expect(matchingModels(names, "  ")).toEqual([]);
  });
});

describe("specsFromRecord", () => {
  it("describes a gas engine, turbo, transmission and MPG in plain words", () => {
    expect(specs(39568, CIVIC_1_5_TURBO)).toEqual({
      id: 39568,
      engine: "4 cyl, 1.5 L turbo",
      transmission: "Automatic (CVT)",
      drive: "Front-Wheel Drive",
      fuel: "Regular Gasoline",
      cityMpg: 32,
      highwayMpg: 42,
      combinedMpg: 36,
      annualFuelCost: 1650,
      electricRange: undefined,
      isElectric: false,
      vehicleClass: "Midsize Cars",
    });
  });

  it("gives electric cars a motor and range instead of cylinders", () => {
    expect(specs(45011, MODEL_3)).toMatchObject({
      engine: "Electric motor",
      isElectric: true,
      electricRange: 358,
      transmission: "Automatic (1-speed)",
    });
  });

  it("rejects an answer that isn't a vehicle", () => {
    expect(specsFromRecord(1, null)).toBeNull();
    expect(specsFromRecord(1, { comb08: "0" })).toBeNull();
  });
});

describe("transmissionText", () => {
  it("shortens fueleconomy.gov's transmission codes", () => {
    expect(transmissionText("Automatic (S8)")).toBe("Automatic (8-speed)");
    expect(transmissionText("Manual 6-spd")).toBe("Manual (6-speed)");
    expect(transmissionText("")).toBe("Not listed");
  });
});

describe("specRows", () => {
  it("shows one version's specs, with higher MPG and lower fuel cost green", () => {
    const rows = specRows([
      done(specs(1, CIVIC_2_0)),
      done(specs(2, CIVIC_1_5_TURBO)),
    ]);
    const row = (label: string) => rows.find((r) => r.label === label)!;
    expect(row("Engine").cells.map((c) => c.text)).toEqual([
      "4 cyl, 2.0 L",
      "4 cyl, 1.5 L turbo",
    ]);
    expect(row("MPG combined").cells).toEqual([
      { text: "34 mpg", isBest: false, behind: "−2" },
      { text: "36 mpg", isBest: true },
    ]);
    expect(row("Fuel cost per year").cells).toEqual([
      { text: "$1,750/yr", isBest: false, behind: "+$100" },
      { text: "$1,650/yr", isBest: true },
    ]);
    // Neither car is electric, so there's no Electric range row.
    expect(rows.some((r) => r.label === "Electric range")).toBe(false);
  });

  it("shows ranges when the car was saved without a version", () => {
    const [engine, , drive, , , , combined] = specRows([
      done(specs(1, CIVIC_2_0), specs(2, CIVIC_1_5_TURBO)),
    ]);
    expect(engine.cells[0].text).toBe("4 cyl, 2.0 L or 4 cyl, 1.5 L turbo");
    // Both versions are front-wheel drive, so Drive doesn't say it varies.
    expect(drive.cells[0]).toEqual({
      text: "Front-Wheel Drive",
      isBest: false,
    });
    expect(combined.cells[0]).toEqual({
      text: "34–36 mpg",
      isBest: false,
      note: "Varies by version",
    });
  });

  it("says when specs are loading, unreachable or not found, instead of guessing", () => {
    const [engine] = specRows([
      { status: "loading" },
      { status: "error" },
      done(),
    ]);
    expect(engine.cells.map((c) => c.text)).toEqual([
      "Loading…",
      "Couldn't reach fueleconomy.gov",
      "Specs not found",
    ]);
  });

  it("adds an Electric range row and MPGe when an electric car is compared", () => {
    const rows = specRows([done(specs(1, CIVIC_2_0)), done(specs(2, MODEL_3))]);
    const range = rows.find((r) => r.label === "Electric range")!;
    expect(range.cells.map((c) => c.text)).toEqual(["—", "358 mi"]);
    expect(rows.find((r) => r.label === "MPG city")!.cells[1].text).toBe(
      "134 MPGe",
    );
  });
});

describe("fetchVersions and fetchCarSpecs", () => {
  const civic2018 = { year: 2018, make: "Honda", model: "Civic" };
  const answers = {
    "menu/model?year=2018&make=Honda": {
      menuItem: [
        { text: "Accord", value: "Accord" },
        { text: "Civic 4Dr", value: "Civic 4Dr" },
        { text: "Civic Si 4Dr", value: "Civic Si 4Dr" },
      ],
    },
    "model=Civic 4Dr": {
      menuItem: [
        { text: "Auto (variable gear ratios), 4 cyl, 2.0 L", value: "39566" },
      ],
    },
    // fueleconomy.gov sends a lone version as an object, not a list.
    "model=Civic Si 4Dr": {
      menuItem: { text: "Man 6-spd, 4 cyl, 1.5 L, Turbo", value: "39569" },
    },
    "vehicle/39566": CIVIC_2_0,
    "vehicle/39569": CIVIC_1_5_TURBO,
  };

  it("lists every version of the model, named by fueleconomy.gov's model", async () => {
    expect(await fetchVersions(civic2018, fakeFetch(answers))).toEqual([
      {
        id: 39566,
        label: "Civic 4Dr · Auto (variable gear ratios), 4 cyl, 2.0 L",
      },
      { id: 39569, label: "Civic Si 4Dr · Man 6-spd, 4 cyl, 1.5 L, Turbo" },
    ]);
  });

  it("finds no versions for a model fueleconomy.gov doesn't know", async () => {
    const lookup = { ...civic2018, model: "Pilot" };
    expect(await fetchVersions(lookup, fakeFetch(answers))).toEqual([]);
  });

  it("fetches only the picked version, or every version when none was picked", async () => {
    const picked = await fetchCarSpecs(civic2018, 39569, fakeFetch(answers));
    expect(picked.map((s) => s.id)).toEqual([39569]);
    const all = await fetchCarSpecs(civic2018, undefined, fakeFetch(answers));
    expect(all.map((s) => s.id)).toEqual([39566, 39569]);
  });
});

describe("specsSummary", () => {
  it("sums up one version as three headline numbers and two short lines", () => {
    expect(specsSummary([specs(1, CIVIC_2_0)])).toEqual({
      combinedMpg: "34",
      mpgUnit: "mpg",
      fuelCost: "$1,750",
      drive: "FWD",
      city: { low: 31, high: 31 },
      highway: { low: 40, high: 40 },
      mpgScale: 60,
      engineLine: "4 cyl, 2.0 L · Automatic (CVT)",
      fuelLine: "Regular gas · Midsize car",
      varies: false,
    });
  });

  it("shows ranges, and says it varies, for a car saved without a version", () => {
    const summary = specsSummary([
      specs(1, CIVIC_2_0),
      specs(2, CIVIC_1_5_TURBO),
    ])!;
    expect(summary.combinedMpg).toBe("34–36");
    expect(summary.fuelCost).toBe("$1,650–$1,750");
    expect(summary.engineLine).toBe(
      "4 cyl, 2.0 L or 4 cyl, 1.5 L turbo · Automatic (CVT)",
    );
    expect(summary.varies).toBe(true);
  });

  it("gives electric cars MPGe, their range and a longer MPG scale", () => {
    expect(specsSummary([specs(1, MODEL_3)])).toMatchObject({
      combinedMpg: "131",
      mpgUnit: "MPGe",
      drive: "AWD",
      mpgScale: 150,
      fuelLine: "Electric · 358 mi range · Midsize car",
    });
  });

  it("has nothing to show when no specs were found", () => {
    expect(specsSummary([])).toBeNull();
  });
});

describe("driveShort", () => {
  it("shortens fueleconomy.gov's drive names", () => {
    expect(driveShort("Rear-Wheel Drive")).toBe("RWD");
    expect(driveShort("4-Wheel or All-Wheel Drive")).toBe("4WD/AWD");
    expect(driveShort("Part-time 4-Wheel Drive")).toBe("4WD");
  });
});

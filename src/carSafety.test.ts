import { describe, expect, it } from "vitest";
import {
  crashTestFamily,
  displayName,
  fetchSafetyFacts,
  partName,
  recallTrims,
  safetyRows,
  starRange,
  type SafetyFacts,
  type SafetyLookup,
} from "./carSafety";

function done(facts: SafetyFacts): SafetyLookup {
  return { status: "done", facts };
}

const fiveStarsTwoRecalls = done({
  stars: { low: 5, high: 5 },
  recalls: [
    { part: "Fuel pump", year: "2020" },
    { part: "Labels", year: "2018" },
  ],
});
const fourStarsNoRecalls = done({ stars: { low: 4, high: 4 }, recalls: [] });

describe("safetyRows", () => {
  it("marks more stars and fewer recalls green, and says how far behind the others are", () => {
    const [stars, recalls] = safetyRows([
      fiveStarsTwoRecalls,
      fourStarsNoRecalls,
    ]);
    expect(stars.label).toBe("Safety rating");
    expect(stars.cells).toEqual([
      { text: "5 stars of 5", isBest: true },
      { text: "4 stars of 5", isBest: false, behind: "1 star lower" },
    ]);
    expect(recalls.cells[0]).toMatchObject({
      text: "2 recalls",
      isBest: false,
      behind: "+2",
      list: ["Fuel pump (2020)", "Labels (2018)"],
    });
    expect(recalls.cells[1]).toMatchObject({
      text: "No recalls",
      isBest: true,
    });
  });

  it("doesn't call a car best while the other is still loading or couldn't be reached", () => {
    const [stars] = safetyRows([fiveStarsTwoRecalls, { status: "loading" }]);
    expect(stars.cells).toEqual([
      { text: "5 stars of 5", isBest: false },
      { text: "Loading…", isBest: false },
    ]);
    const [, recalls] = safetyRows([{ status: "error" }, fourStarsNoRecalls]);
    expect(recalls.cells[0]).toEqual({
      text: "Couldn't reach NHTSA",
      isBest: false,
    });
    expect(recalls.cells[1].isBest).toBe(false);
  });

  it("says a model was never crash-tested instead of giving it zero stars", () => {
    const [stars] = safetyRows([
      done({ stars: null, recalls: [] }),
      fiveStarsTwoRecalls,
      fourStarsNoRecalls,
    ]);
    expect(stars.cells[0]).toEqual({ text: "Not crash-tested", isBest: false });
    expect(stars.cells[1].isBest).toBe(true);
  });

  it("shows a range, judged by the weakest version, when versions are rated differently", () => {
    const [stars] = safetyRows([
      done({ stars: { low: 4, high: 5 }, recalls: [] }),
      fiveStarsTwoRecalls,
    ]);
    expect(stars.cells[0]).toMatchObject({
      text: "4–5 stars of 5",
      isBest: false,
      note: "Varies by version (2-door, 4-door, …)",
    });
  });
});

describe("starRange", () => {
  it("ignores versions NHTSA didn't rate", () => {
    expect(starRange(["5", "Not Rated", "4"])).toEqual({ low: 4, high: 5 });
    expect(starRange(["Not Rated", undefined])).toBeNull();
  });
});

describe("partName", () => {
  it("turns NHTSA's part path into a plain name", () => {
    expect(partName("FUEL SYSTEM, GASOLINE:DELIVERY:FUEL PUMP")).toBe(
      "Fuel pump",
    );
    expect(partName("AIR BAGS:SENSOR; SEAT BELTS")).toBe("Sensor");
    expect(partName("")).toBe("Other");
  });
});

describe("fetchSafetyFacts", () => {
  it("collects each version's stars and the model year's recalls from NHTSA", async () => {
    const responses: Record<string, unknown> = {
      "https://api.nhtsa.gov/SafetyRatings/modelyear/2018/make/Honda/model/Civic":
        { Results: [{ VehicleId: 1 }, { VehicleId: 2 }] },
      "https://api.nhtsa.gov/SafetyRatings/VehicleId/1": {
        Results: [{ OverallRating: "5" }],
      },
      "https://api.nhtsa.gov/SafetyRatings/VehicleId/2": {
        Results: [{ OverallRating: "4" }],
      },
      "https://api.nhtsa.gov/recalls/recallsByVehicle?make=Honda&model=Civic&modelYear=2018":
        {
          results: [
            {
              Component: "STEERING:ELECTRIC POWER ASSIST SYSTEM",
              ReportReceivedDate: "07/12/2018",
            },
          ],
        },
    };
    const fakeFetch = (async (url: string) => {
      if (!(url in responses)) return new Response("", { status: 404 });
      return new Response(JSON.stringify(responses[url]));
    }) as typeof fetch;

    await expect(
      fetchSafetyFacts(
        { year: 2018, make: "Honda", model: "Civic" },
        fakeFetch,
      ),
    ).resolves.toEqual({
      stars: { low: 4, high: 5 },
      recalls: [{ part: "Electric power assist system", year: "2018" }],
    });
  });
});

describe("crashTestFamily", () => {
  const bmw = ["2 SERIES", "3 SERIES", "3 SERIES GT", "X3", "M4"];
  const mercedes = ["C-CLASS", "C-CLASS CABRIOLET", "GLC-CLASS", "E-CLASS"];
  const lexus = ["ES 300H", "ES 350", "IS300", "RX350"];

  it("finds the crash-tested family a trim belongs to", () => {
    expect(crashTestFamily("330i", bmw)).toEqual(["3 SERIES"]);
    expect(crashTestFamily("M340i", bmw)).toEqual(["3 SERIES"]);
    expect(crashTestFamily("C300", mercedes)).toEqual(["C-CLASS"]);
    expect(crashTestFamily("GLC 300", mercedes)).toEqual(["GLC-CLASS"]);
    expect(crashTestFamily("ES", lexus)).toEqual(["ES 300H", "ES 350"]);
  });

  it("matches names that differ only in spaces, dashes or capitals", () => {
    expect(crashTestFamily("F150", ["F-150", "F-250"])).toEqual(["F-150"]);
    expect(crashTestFamily("x3", bmw)).toEqual(["X3"]);
  });

  it("finds nothing rather than guessing a different model", () => {
    expect(crashTestFamily("530i", bmw)).toEqual([]);
    expect(crashTestFamily("Civic", lexus)).toEqual([]);
    expect(crashTestFamily("", bmw)).toEqual([]);
  });
});

describe("fetchSafetyFacts for a trim the crash-test database files under its family", () => {
  it("rates a 2019 BMW 330i as the 3 Series and says so", async () => {
    const ratings = "https://api.nhtsa.gov/SafetyRatings";
    const responses: Record<string, unknown> = {
      [`${ratings}/modelyear/2019/make/BMW/model/330i`]: { Results: [] },
      [`${ratings}/modelyear/2019/make/BMW`]: {
        Results: [{ Model: "3 SERIES" }, { Model: "X3" }],
      },
      [`${ratings}/modelyear/2019/make/BMW/model/3%20SERIES`]: {
        Results: [{ VehicleId: 7 }],
      },
      [`${ratings}/VehicleId/7`]: { Results: [{ OverallRating: "5" }] },
      "https://api.nhtsa.gov/recalls/recallsByVehicle?make=BMW&model=330i&modelYear=2019":
        {
          results: [
            { Component: "AIR BAGS", ReportReceivedDate: "01/02/2020" },
          ],
        },
    };
    const fakeFetch = (async (url: string) => {
      if (!(url in responses)) return new Response("", { status: 404 });
      return new Response(JSON.stringify(responses[url]));
    }) as typeof fetch;

    const facts = await fetchSafetyFacts(
      { year: 2019, make: "BMW", model: "330i" },
      fakeFetch,
    );
    expect(facts).toEqual({
      stars: { low: 5, high: 5 },
      recalls: [{ part: "Air bags", year: "2020" }],
      ratedAs: "3 Series",
    });
    expect(safetyRows([done(facts)])[0].cells[0].note).toBe(
      "Rated as 3 Series",
    );
  });
});

describe("fetchSafetyFacts for a family the recalls database files under its trims", () => {
  const recalls = "https://api.nhtsa.gov/recalls/recallsByVehicle";
  const noResults = {
    Count: 0,
    Message: "Results returned successfully",
    results: [],
  };
  const responses: Record<string, unknown> = {
    "https://api.nhtsa.gov/SafetyRatings/modelyear/2019/make/Mercedes-Benz/model/C-Class":
      { Results: [{ VehicleId: 3 }] },
    "https://api.nhtsa.gov/SafetyRatings/VehicleId/3": {
      Results: [{ OverallRating: "5" }],
    },
    [`${recalls}?make=Mercedes-Benz&model=C300&modelYear=2019`]: {
      Count: 2,
      results: [
        {
          NHTSACampaignNumber: "18V909000",
          Component: "AIR BAGS",
          ReportReceivedDate: "12/20/2018",
        },
        {
          NHTSACampaignNumber: "20V449000",
          Component: "SEATS",
          ReportReceivedDate: "07/30/2020",
        },
      ],
    },
    [`${recalls}?make=Mercedes-Benz&model=C43&modelYear=2019`]: {
      Count: 1,
      results: [
        {
          NHTSACampaignNumber: "18V909000",
          Component: "AIR BAGS",
          ReportReceivedDate: "12/20/2018",
        },
      ],
    },
  };
  // Like NHTSA, answer every other name with a 400 that says there were no results.
  const fakeFetch = (async (url: string) =>
    url in responses
      ? new Response(JSON.stringify(responses[url]))
      : new Response(JSON.stringify(noResults), {
          status: 400,
        })) as typeof fetch;

  it("collects a 2019 C-Class's recalls from its trims, counting a shared recall once", async () => {
    const facts = await fetchSafetyFacts(
      { year: 2019, make: "Mercedes-Benz", model: "C-Class" },
      fakeFetch,
    );
    expect(facts.stars).toEqual({ low: 5, high: 5 });
    expect(facts.recalls).toEqual([
      { part: "Air bags", year: "2018" },
      { part: "Seats", year: "2020" },
    ]);
  });

  it("reads NHTSA's 400 'no results' as no recalls rather than NHTSA being down", async () => {
    responses[
      "https://api.nhtsa.gov/SafetyRatings/modelyear/2019/make/Mercedes-Benz/model/G-Class"
    ] = { Results: [] };
    responses[
      "https://api.nhtsa.gov/SafetyRatings/modelyear/2019/make/Mercedes-Benz"
    ] = { Results: [] };
    await expect(
      fetchSafetyFacts(
        { year: 2019, make: "Mercedes-Benz", model: "G-Class" },
        fakeFetch,
      ),
    ).resolves.toEqual({ stars: null, recalls: [] });
  });
});

describe("recallTrims", () => {
  it("lists Mercedes trims for a class and nothing for other models", () => {
    expect(recallTrims("C-Class")).toContain("C300");
    expect(recallTrims("GLC-Class")).toContain("GLC350E");
    expect(recallTrims("Civic")).toEqual([]);
  });
});

describe("crashTestFamily for pickups", () => {
  const ford = [
    "F-150 REGULAR CAB",
    "F-150 SUPERCAB",
    "F-250 CREW CAB",
    "FUSION",
  ];
  const chevrolet = [
    "SILVERADO 1500",
    "SILVERADO 2500",
    "SILVERADO 3500",
    "SILVERADO LD 1500",
  ];

  it("rates an F-150 from its cab versions, not the F-250", () => {
    expect(crashTestFamily("F-150", ford)).toEqual([
      "F-150 REGULAR CAB",
      "F-150 SUPERCAB",
    ]);
  });

  it("keeps the Silverado, Silverado HD and Silverado LD apart", () => {
    expect(crashTestFamily("Silverado", chevrolet)).toEqual(["SILVERADO 1500"]);
    expect(crashTestFamily("Silverado HD", chevrolet)).toEqual([
      "SILVERADO 2500",
      "SILVERADO 3500",
    ]);
    expect(crashTestFamily("Silverado LD", chevrolet)).toEqual([
      "SILVERADO LD 1500",
    ]);
  });
});

describe("displayName", () => {
  it("writes NHTSA's capitals as words and shortens long lists", () => {
    expect(displayName(["3 SERIES"])).toBe("3 Series");
    expect(displayName(["ES 300H", "ES 350"])).toBe("ES 300H, ES 350");
    expect(
      displayName(["F-150 REGULAR CAB", "F-150 SUPERCAB", "F-150 SUPER CREW"]),
    ).toBe("F-150 Regular Cab, F-150 Supercab and 1 more");
  });
});

describe("fetchSafetyFacts for a pickup filed under its weight class", () => {
  it("finds a 2019 Silverado's stars and recalls under SILVERADO 1500", async () => {
    const ratings =
      "https://api.nhtsa.gov/SafetyRatings/modelyear/2019/make/Chevrolet";
    const responses: Record<string, unknown> = {
      [`${ratings}/model/Silverado`]: { Results: [] },
      [ratings]: {
        Results: [{ Model: "SILVERADO 1500" }, { Model: "SILVERADO 2500" }],
      },
      [`${ratings}/model/SILVERADO%201500`]: { Results: [{ VehicleId: 9 }] },
      "https://api.nhtsa.gov/SafetyRatings/VehicleId/9": {
        Results: [{ OverallRating: "4" }],
      },
      "https://api.nhtsa.gov/recalls/recallsByVehicle?make=Chevrolet&model=SILVERADO+1500&modelYear=2019":
        {
          results: [
            {
              NHTSACampaignNumber: "19V001000",
              Component: "BRAKES",
              ReportReceivedDate: "01/04/2019",
            },
          ],
        },
    };
    const fakeFetch = (async (url: string) =>
      url in responses
        ? new Response(JSON.stringify(responses[url]))
        : new Response(JSON.stringify({ Count: 0, results: [] }), {
            status: 400,
          })) as typeof fetch;

    await expect(
      fetchSafetyFacts(
        { year: 2019, make: "Chevrolet", model: "Silverado" },
        fakeFetch,
      ),
    ).resolves.toEqual({
      stars: { low: 4, high: 4 },
      recalls: [{ part: "Brakes", year: "2019" }],
      ratedAs: "Silverado 1500",
    });
  });
});

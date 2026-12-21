import { describe, expect, it } from "vitest";
import {
  fetchModels,
  fetchModelsAnyYear,
  mergeModelNames,
  nhtsaCategories,
} from "./carModels";

/** The categories as a sorted list, for easy comparing. */
function listed(make: string, year: string, model: string): string[] {
  return [...(nhtsaCategories(make, year, model) ?? [])].sort();
}

function jsonResponse(models: string[], status = 200): Response {
  return new Response(
    JSON.stringify({ Results: models.map((Model_Name) => ({ Model_Name })) }),
    { status },
  );
}

describe("mergeModelNames", () => {
  it("combines lists, drops duplicates and blanks, and sorts A-Z", () => {
    expect(
      mergeModelNames([
        ["Civic", "Accord", " "],
        ["CR-V", "civic"],
        ["Ridgeline"],
      ]),
    ).toEqual(["Accord", "Civic", "CR-V", "Ridgeline"]);
  });
});

describe("fetchModels", () => {
  it("asks NHTSA for cars, SUVs and trucks and merges the answers", async () => {
    const requested: string[] = [];
    const fakeFetch = (async (url: string) => {
      requested.push(decodeURIComponent(url));
      if (url.includes("truck")) return jsonResponse(["Ridgeline"]);
      if (url.includes("mpv")) return jsonResponse(["CR-V", "Pilot"]);
      return jsonResponse(["Civic", "Accord"]);
    }) as typeof fetch;

    const models = await fetchModels("Honda", "2018", fakeFetch);

    expect(models).toEqual(["Accord", "Civic", "CR-V", "Pilot", "Ridgeline"]);
    expect(requested).toHaveLength(3);
    expect(requested.every((url) => url.startsWith("https://"))).toBe(true);
    expect(requested[0]).toContain("/make/Honda/modelyear/2018/");
  });

  it("can list a make's models from every year, for searching used cars", async () => {
    const requested: string[] = [];
    const fakeFetch = (async (url: string) => {
      requested.push(decodeURIComponent(url));
      return jsonResponse(
        url.includes("/vehicletype/car") ? ["428i", "330i"] : [],
      );
    }) as typeof fetch;

    expect(await fetchModelsAnyYear("BMW", fakeFetch)).toEqual([
      "330i",
      "428i",
    ]);
    expect(requested[0]).toContain("/make/BMW/vehicletype/car");
    expect(requested.some((url) => url.includes("modelyear"))).toBe(false);
  });

  it("remembers whether each model is listed as a car, SUV/van or truck", async () => {
    const fakeFetch = (async (url: string) => {
      if (url.includes("truck")) return jsonResponse(["Cybertruck"]);
      if (url.includes("mpv")) return jsonResponse(["Model Y"]);
      return jsonResponse(["Model 3"]);
    }) as typeof fetch;

    await fetchModels("Tesla", "2025", fakeFetch);

    expect(listed("Tesla", "2025", "Cybertruck")).toEqual(["truck"]);
    expect(listed("tesla", "2025", "model y")).toEqual(["mpv"]);
    expect(listed("Tesla", "2025", "Model 3")).toEqual(["car"]);
    expect(listed("Tesla", "2025", "Roadster")).toEqual([]);
    expect(listed("Tesla", "2019", "Cybertruck")).toEqual([]);
  });

  it("keeps both categories for a model NHTSA lists under two types", async () => {
    // As NHTSA does for 2019: the C-Class sedan as a car and an SUV, the Sprinter van as an
    // SUV and a truck.
    const fakeFetch = (async (url: string) => {
      if (url.includes("truck")) return jsonResponse(["Sprinter"]);
      if (url.includes("mpv"))
        return jsonResponse(["C-Class", "GLE-Class", "Sprinter"]);
      return jsonResponse(["C-Class", "E-Class"]);
    }) as typeof fetch;

    await fetchModels("Mercedes-Benz", "2019", fakeFetch);

    expect(listed("Mercedes-Benz", "2019", "C-Class")).toEqual(["car", "mpv"]);
    expect(listed("Mercedes-Benz", "2019", "Sprinter")).toEqual([
      "mpv",
      "truck",
    ]);
    expect(listed("Mercedes-Benz", "2019", "GLE-Class")).toEqual(["mpv"]);
    expect(listed("Mercedes-Benz", "2019", "E-Class")).toEqual(["car"]);
  });

  it("returns an empty list when NHTSA knows no models", async () => {
    const fakeFetch = (async () => jsonResponse([])) as typeof fetch;
    expect(await fetchModels("Nomake", "2001", fakeFetch)).toEqual([]);
  });

  it("fails clearly when NHTSA is down, so the app can fall back to typing", async () => {
    const fakeFetch = (async () => jsonResponse([], 503)) as typeof fetch;
    await expect(fetchModels("Toyota", "2015", fakeFetch)).rejects.toThrow(
      "503",
    );
  });

  it("does not cache a failure, so a later try can succeed", async () => {
    const failing = (async () => jsonResponse([], 500)) as typeof fetch;
    await expect(fetchModels("Kia", "2019", failing)).rejects.toThrow();
    const working = (async () => jsonResponse(["Soul"])) as typeof fetch;
    expect(await fetchModels("Kia", "2019", working)).toEqual(["Soul"]);
  });
});

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Listing } from "./listing";
import { loadListings, saveListings } from "./listingStore";
import {
  addCustomFeature,
  confirmedMatches,
  dealbreakerVerdict,
  evidenceLabel,
  featureEvidence,
  dealerMessage,
  FEATURE_OPTIONS,
  featuresFromListing,
  fillAnswers,
  isFeatureAnswers,
  loadMustHaves,
  mustHaveStatus,
  mustHaveSummary,
  saveMustHaves,
  setAnswer,
  setDealbreaker,
  toggleMustHave,
  withoutSource,
  type Feature,
} from "./mustHaves";

const option = (id: string): Feature =>
  FEATURE_OPTIONS.find((feature) => feature.id === id)!;
/** Finish line picks. */
const picked = [
  option("heated-seats"),
  option("blind-spot"),
  option("carplay"),
];

/** A minimal in-memory stand-in for the browser's localStorage. */
function fakeStorage(): Storage {
  const items = new Map<string, string>();
  return {
    get length() {
      return items.size;
    },
    clear: () => items.clear(),
    getItem: (key) => items.get(key) ?? null,
    key: (index) => [...items.keys()][index] ?? null,
    removeItem: (key) => void items.delete(key),
    setItem: (key, value) => void items.set(key, value),
  };
}

describe("must-haves", () => {
  it("sorts one car's features into has, missing and ask the dealer", () => {
    let answers = setAnswer(undefined, "heated-seats", "yes");
    answers = setAnswer(answers, "blind-spot", "no");
    const status = mustHaveStatus(picked, answers);
    expect(status.ask.map((f) => f.label)).toEqual([
      "Apple CarPlay / Android Auto",
    ]);
    expect(mustHaveSummary(status)).toBe(
      "Has 1 of 3 · Missing: Blind spot monitoring",
    );
  });

  it("puts every feature under ask the dealer for a car with no answers", () => {
    const status = mustHaveStatus(picked, undefined);
    expect(status.ask).toHaveLength(3);
    expect(mustHaveSummary(status)).toBe("Has 0 of 3");
  });

  it("goes back to not sure when an answer is cleared", () => {
    const answers = setAnswer(
      setAnswer(undefined, "awd", "yes"),
      "awd",
      undefined,
    );
    expect(answers).toEqual({});
  });

  it("picks, unpicks and adds the user's own features", () => {
    const one = toggleMustHave([], option("sunroof"));
    expect(toggleMustHave(one, option("sunroof"))).toEqual([]);
    const added = addCustomFeature(one, "  Tow   hitch ", "mine-1");
    expect("features" in added && added.features.at(-1)).toEqual({
      id: "mine-1",
      label: "Tow hitch",
    });
    expect(addCustomFeature(one, "sunroof", "x")).toEqual({
      error: "That's already one of your must-haves.",
    });
    // Typing a common feature by name picks that one rather than making a copy.
    const typed = addCustomFeature([], "AWD", "x");
    expect("features" in typed && typed.features).toEqual([option("awd")]);
  });

  it("rejects damaged saved answers", () => {
    expect(isFeatureAnswers({ awd: "maybe" })).toBe(false);
    expect(isFeatureAnswers(["yes"])).toBe(false);
  });
});

describe("must-haves in storage", () => {
  beforeEach(() => vi.stubGlobal("localStorage", fakeStorage()));
  afterEach(() => vi.unstubAllGlobals());

  it("keeps the picked features, and each Camry's own answers, after a reload", () => {
    saveMustHaves(picked);
    const answers = setAnswer(
      setAnswer(undefined, "heated-seats", "yes"),
      "blind-spot",
      "no",
    );
    const a = new Listing("a", "Toyota", "Camry", 2018, 17000, 45000);
    const b = new Listing("b", "Toyota", "Camry", 2019, 17500, 40000);
    saveListings([a.with({ features: answers }), b]);

    const features = loadMustHaves();
    const [loadedA, loadedB] = loadListings();
    expect(mustHaveSummary(mustHaveStatus(features, loadedA.features))).toBe(
      "Has 1 of 3 · Missing: Blind spot monitoring",
    );
    expect(mustHaveStatus(features, loadedA.features).ask).toHaveLength(1);
    expect(mustHaveStatus(features, loadedB.features).ask).toHaveLength(3);
  });
});

/** Dealbreaker finish line: heated seats and CarPlay are dealbreakers, blind spot nice to have. */
const marked = setDealbreaker(
  setDealbreaker(picked, "heated-seats", true),
  "carplay",
  true,
);
const firstCamry = new Listing("a", "Toyota", "Camry", 2018, 17000, 45000).with(
  {
    features: setAnswer(
      setAnswer(undefined, "heated-seats", "yes"),
      "blind-spot",
      "no",
    ),
  },
);
const secondCamry = new Listing(
  "b",
  "Toyota",
  "Camry",
  2019,
  17500,
  40000,
).with({ features: setAnswer(undefined, "heated-seats", "no") });

describe("dealbreakers", () => {
  it("as filters, a picked feature shows only cars that have it", () => {
    // The first Camry has heated seats, the second doesn't, the third is Not sure.
    const thirdCamry = new Listing("c", "Toyota", "Camry", 2020, 19000, 30000);
    const cars = [firstCamry, secondCamry, thirdCamry];
    expect(
      confirmedMatches(cars, [option("heated-seats")]).map((car) => car.id),
    ).toEqual(["a"]);
    // Unpicked: every car again.
    expect(confirmedMatches(cars, [])).toEqual(cars);
  });

  it("asks to check a dealbreaker that's still Not sure", () => {
    expect(
      dealbreakerVerdict(mustHaveStatus(marked, firstCamry.features)),
    ).toBe("check");
    expect(
      dealbreakerVerdict(mustHaveStatus(picked, firstCamry.features)),
    ).toBe("ok");
  });

  it("can go back to nice to have", () => {
    const back = setDealbreaker(marked, "carplay", false);
    expect(back.find((f) => f.id === "carplay")).toEqual(option("carplay"));
  });

  it("writes one message for the dealer, dealbreakers first", () => {
    const ask = mustHaveStatus(
      [option("sunroof"), ...marked],
      firstCamry.features,
    ).ask;
    expect(dealerMessage(firstCamry, ask)).toBe(
      [
        "Hi! I'm interested in the 2018 Toyota Camry you have listed for $17,000.",
        "Before I come in, could you confirm whether it has each of these?",
        "- Apple CarPlay / Android Auto",
        "- Sunroof",
        "Thanks!",
      ].join("\n"),
    );
  });
});

describe("dealbreakers in storage", () => {
  beforeEach(() => vi.stubGlobal("localStorage", fakeStorage()));
  afterEach(() => vi.unstubAllGlobals());

  it("keeps which features are dealbreakers after a refresh", () => {
    saveMustHaves(marked);
    expect(loadMustHaves()).toEqual(marked);
  });

  it("ignores a damaged dealbreaker mark", () => {
    localStorage.setItem(
      "carpick.must-haves",
      JSON.stringify([{ id: "awd", label: "AWD", dealbreaker: "yes" }]),
    );
    expect(loadMustHaves()).toEqual([]);
  });
});

describe("only confirmed matches", () => {
  const awd = { id: "awd", label: "AWD" };
  const camera = { id: "backup-camera", label: "Backup camera" };
  const both = new Listing("both", "BMW", "430i", 2019, 16988, 98997).with({
    features: { awd: "yes", "backup-camera": "yes" },
  });
  const notSure = new Listing(
    "unsure",
    "Honda",
    "Civic",
    2018,
    15500,
    60000,
  ).with({ features: { awd: "yes" } });
  const doesnt = new Listing("no", "Audi", "A5", 2014, 13995, 72000).with({
    features: { awd: "yes", "backup-camera": "no" },
  });

  it("keeps only cars marked Has it for every feature picked", () => {
    expect(
      confirmedMatches([both, notSure, doesnt], [awd, camera]).map((c) => c.id),
    ).toEqual(["both"]);
  });

  it("fills in Has it from the listing or VIN, saying where, but never over the user's answer", () => {
    const filled = fillAnswers(
      doesnt,
      ["awd", "backup-camera", "keyless"],
      "vin",
    );
    expect(filled.features).toEqual({
      awd: "yes",
      "backup-camera": "no",
      keyless: "yes",
    });
    // Only the one CarPick filled in has a source.
    expect(filled.featureSources).toEqual({ keyless: "vin" });
  });

  it("forgets where a feature came from once the user answers it", () => {
    expect(withoutSource({ awd: "listing", keyless: "vin" }, "awd")).toEqual({
      keyless: "vin",
    });
    expect(withoutSource({ awd: "listing" }, "awd")).toBeUndefined();
  });

  it("reads AWD and a third row from what the dealer listing says", () => {
    expect(featuresFromListing({ drivetrain: "AWD", seats: 5 })).toEqual([
      "awd",
    ]);
    expect(featuresFromListing({ drivetrain: "4WD", seats: 8 })).toEqual([
      "awd",
      "third-row",
    ]);
    expect(featuresFromListing({ drivetrain: "FWD", seats: 5 })).toEqual([]);
  });
});

describe("how CarPick knows a car has a must-have", () => {
  it("says has it, doesn't or not sure, and whether it came from the checklist, listing or VIN", () => {
    const cruise = { id: "adaptive-cruise", label: "Adaptive cruise control" };
    const awd = { id: "awd", label: "AWD" };
    const camera = { id: "backup-camera", label: "Backup camera" };
    const sunroof = { id: "sunroof", label: "Sunroof" };
    const heated = { id: "heated-seats", label: "Heated seats" };
    const car = {
      features: {
        "adaptive-cruise": "yes",
        awd: "yes",
        "backup-camera": "yes",
        sunroof: "no",
      } as const,
      featureSources: { awd: "listing", "backup-camera": "vin" } as const,
    };
    const evidence = featureEvidence(car, [
      cruise,
      awd,
      camera,
      sunroof,
      heated,
    ]);
    expect(
      evidence.map(
        (e) => `${e.feature.label}: ${e.answer} (${evidenceLabel(e)})`,
      ),
    ).toEqual([
      "Adaptive cruise control: yes (your checklist)",
      "AWD: yes (dealer listing)",
      "Backup camera: yes (VIN)",
      "Sunroof: no (your checklist)",
      "Heated seats: unsure (not sure)",
    ]);
  });
});

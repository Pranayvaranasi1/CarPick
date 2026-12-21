import { describe, expect, it } from "vitest";
import { featuresInText } from "./listingFeatures";
import { FEATURE_OPTIONS } from "./mustHaves";

/** Text copied from BMW of Manhattan's page for the 2026 430i xDrive (WBA63DA03TCV21978). */
const BMW_LISTING =
  "Lane Keeping Assist, WiFi Hotspot, Cross-Traffic Alert, Apple CarPlay®, Blind Spot Monitor. " +
  "Heated Seats, Heated Mirrors, Active Cruise Control with Stop & Go, Rear View Camera, " +
  "Comfort Access keyless entry, SensaTec Leatherette, xDrive.";

const found = (text: string) => featuresInText(text, FEATURE_OPTIONS);

describe("features in a dealer listing", () => {
  it("finds the must-haves in a real BMW listing, by the names dealers use", () => {
    expect(found(BMW_LISTING)).toEqual([
      "heated-seats",
      "blind-spot",
      "carplay",
      "backup-camera",
      "adaptive-cruise",
      "lane-keep",
      "awd",
      "keyless",
    ]);
  });

  it("counts Apple CarPlay alone, or Android Auto alone, for CarPlay / Android Auto", () => {
    expect(found("Apple CarPlay®")).toEqual(["carplay"]);
    expect(found("Android Auto compatible")).toEqual(["carplay"]);
    expect(found("CarPlay")).toEqual(["carplay"]);
  });

  it("doesn't count leatherette or a leather steering wheel as leather seats", () => {
    expect(found("SensaTec Leatherette upholstery")).toEqual([]);
    expect(found("Black leather seats")).toEqual(["leather"]);
    expect(found("Vernasca Leather upholstery")).toEqual(["leather"]);
    expect(found("Leather Steering Wheel")).toEqual([]);
    expect(found("Cloth seats, manual windows")).toEqual([]);
  });

  it("works across brands, with the names their dealer listings use", () => {
    // Lines copied from real dealer listings (December 2026).
    const listings: Record<string, string> = {
      "2021 Honda CR-V Touring":
        "Adaptive Cruise Control (ACC) with Low-Speed Follow\nApple CarPlay/Android Auto\nBlind Spot Information (BSI) System warning\nExterior Parking Camera Rear\nHeated door mirrors\nHeated Front Bucket Seats\nLeather Seat Trim\nLeather Shift Knob\nPower moonroof\nRemote keyless entry",
      "2025 Toyota RAV4 Hybrid XLE":
        "4WD/AWD\nKeyless Entry\nRear View Camera\nFabric Seat Trim\nHeated door mirrors",
      "2024 Ford F-150 XLT":
        "Remote Start\nAndroid Auto\nApple CarPlay\nKeyless Entry\nLane Departure Warning\nPart-Time Four-Wheel Drive",
      "2024 Chevrolet Equinox LS":
        "Premium Cloth Seat Trim\nRemote Start\nLane Keep Assist\nWireless Apple CarPlay/Wireless Android Auto capability",
      "2022 Kia Telluride SX":
        "Adaptive Cruise Control\nRemote Start\n3rd Row Seating\nKeyless Ignition System\nLeather Seats",
      "2022 Mercedes-Benz AMG GLC 43":
        "AMG Performance 4MATIC All-Wheel Drive\nPanorama Sunroof\nHeated Front Seats\nApple CarPlay & Android Auto\nBackup Camera\nBlind Spot Assist\nKEYLESS-GO with Push-Button Start",
    };
    const results = Object.fromEntries(
      Object.entries(listings).map(([car, text]) => [car, found(text)]),
    );
    expect(results).toEqual({
      "2021 Honda CR-V Touring": [
        "heated-seats",
        "blind-spot",
        "carplay",
        "backup-camera",
        "adaptive-cruise",
        "sunroof",
        "keyless",
        "leather",
      ],
      "2025 Toyota RAV4 Hybrid XLE": ["backup-camera", "awd", "keyless"],
      // Lane departure warning only warns, so it isn't lane keep assist.
      "2024 Ford F-150 XLT": ["carplay", "remote-start", "awd", "keyless"],
      "2024 Chevrolet Equinox LS": ["carplay", "lane-keep", "remote-start"],
      "2022 Kia Telluride SX": [
        "adaptive-cruise",
        "remote-start",
        "keyless",
        "leather",
        "third-row",
      ],
      "2022 Mercedes-Benz AMG GLC 43": [
        "heated-seats",
        "blind-spot",
        "carplay",
        "backup-camera",
        "sunroof",
        "awd",
        "keyless",
      ],
    });
  });

  it("knows other brands' names: Smart Cruise, DISTRONIC, BLIS, Side Blind Zone, Rear Vision", () => {
    expect(found("Smart Cruise Control with Stop & Go")).toEqual([
      "adaptive-cruise",
    ]);
    expect(found("DISTRONIC PLUS")).toEqual(["adaptive-cruise"]);
    expect(found("BLIS® with Cross-Traffic Alert")).toEqual(["blind-spot"]);
    expect(found("Side Blind Zone Alert")).toEqual(["blind-spot"]);
    expect(found("Rear Vision Camera")).toEqual(["backup-camera"]);
    expect(found("Lane Tracing Assist")).toEqual(["lane-keep"]);
    expect(found("4MOTION")).toEqual(["awd"]);
  });

  it("doesn't let one item's words join the next one's", () => {
    // "Heated" mirrors and a "seat" on the next line aren't heated seats.
    expect(found("Heated door mirrors\nPower driver seat")).toEqual([]);
    expect(found("Heated mirrors, Bucket seats")).toEqual([]);
  });

  it("finds the user's own must-haves by their words", () => {
    expect(
      featuresInText("Includes a Harman Kardon sound system", [
        { id: "custom-1", label: "Harman Kardon" },
      ]),
    ).toEqual(["custom-1"]);
    // As BMW of Manhattan writes it.
    expect(
      featuresInText("harman/kardon® Surround Sound System", [
        { id: "custom-1", label: "Harman Kardon" },
      ]),
    ).toEqual(["custom-1"]);
    // Whole words only: "Harman" alone isn't "Harman Kardon".
    expect(
      featuresInText("Harmanite trim", [{ id: "custom-1", label: "Harman" }]),
    ).toEqual([]);
  });
});

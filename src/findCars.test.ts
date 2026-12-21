import { describe, expect, it } from "vitest";
import {
  basisChanged,
  bodyTypeFor,
  dealerLine,
  dealerLocation,
  fetchCarPhoto,
  foundTitle,
  isSaved,
  marketBasis,
  nearestFirst,
  pickerModel,
  searchCars,
  type FoundCar,
  withFound,
} from "./findCars";
import { Listing } from "./listing";

/** The Camry as typed into Add a car after picking the listing. */
const typedCamry = new Listing("car-1", "Toyota", "Camry", 2019, 21500, 38000);

const camry: FoundCar = {
  id: "abc-1",
  vin: "4T1B11HK5KU000001",
  year: 2019,
  make: "Toyota",
  model: "Camry",
  trim: "SE",
  bodyType: "Sedan",
  price: 21500,
  miles: 38000,
  dealerName: "Example Toyota",
  city: "Lafayette",
  state: "IN",
  zip: "47901",
  latitude: 40.42,
  longitude: -86.88,
  distance: 3.2,
  listingUrl: "https://dealer.example/camry-1",
  photo: "https://photos.example/camry-1.jpg",
};

describe("Dealer listings", () => {
  it("saves the picked listing's photo, dealer, trim, VIN and link with the car", () => {
    expect(withFound(typedCamry, camry)).toMatchObject({
      make: "Toyota",
      model: "Camry",
      price: 21500,
      photoUrl: "https://photos.example/camry-1.jpg",
      found: {
        vin: camry.vin,
        listingUrl: camry.listingUrl,
        dealer: "Example Toyota",
        trim: "SE",
      },
    });
  });

  it("places a dealer on the map only when auto.dev gave its spot", () => {
    expect(dealerLocation(camry)).toEqual({
      label: "47901",
      lat: 40.42,
      lon: -86.88,
    });
    expect(dealerLocation({ ...camry, latitude: undefined })).toBeUndefined();
  });

  it("leaves the listing off when the form was changed to another car", () => {
    const changed = new Listing("car-1", "Honda", "Civic", 2019, 21500, 38000);
    expect(withFound(changed, camry).found).toBeUndefined();
    expect(withFound(typedCamry, null).found).toBeUndefined();
  });

  it("scores a car again when its price, miles, year, ZIP or type changes", () => {
    const car = typedCamry.with({
      bodyType: "sedan",
      location: { label: "47901", lat: 40.42, lon: -86.88 },
    });
    const basis = marketBasis(car);
    expect(basis).toEqual({
      price: 21500,
      mileage: 38000,
      year: 2019,
      zip: "47901",
      body: "sedan",
    });
    expect(basisChanged(car, basis)).toBe(false);
    expect(basisChanged(car.with({ price: 19999 }), basis)).toBe(true);
    expect(basisChanged(car.with({ bodyType: "coupe" }), basis)).toBe(true);
  });

  it("knows a listing is already saved, by VIN or by link", () => {
    const saved = withFound(typedCamry, camry);
    expect(isSaved(camry, [saved])).toBe(true);
    expect(isSaved({ ...camry, vin: undefined }, [saved])).toBe(true);
    expect(
      isSaved({ ...camry, id: "x", vin: "OTHER", listingUrl: undefined }, [
        saved,
      ]),
    ).toBe(false);
  });

  it("maps auto.dev's body types onto CarPick's", () => {
    expect(bodyTypeFor("Pickup")).toBe("pickup");
    expect(bodyTypeFor("SUV")).toBe("suv");
    expect(bodyTypeFor("Minivan")).toBe("minivan");
    expect(bodyTypeFor("Hatchback")).toBe("hatchback");
    expect(bodyTypeFor(undefined)).toBeUndefined();
  });

  it("works out each dealer's distance from the ZIP and puts the nearest first", () => {
    const lafayette = { label: "47901", lat: 40.42, lon: -86.88 };
    const westLafayette = {
      ...camry,
      id: "near",
      distance: undefined,
      latitude: 40.43,
      longitude: -86.91,
    };
    const logansport = {
      ...camry,
      id: "far",
      distance: undefined,
      latitude: 40.75,
      longitude: -86.36,
    };
    const noSpot = {
      ...camry,
      id: "nowhere",
      distance: undefined,
      latitude: undefined,
    };
    const sorted = nearestFirst([noSpot, logansport, westLafayette], lafayette);
    expect(sorted.map((car) => car.id)).toEqual(["near", "far", "nowhere"]);
    expect(sorted[0].distance).toBeCloseTo(1.6, 0);
    expect(sorted[1].distance).toBeGreaterThan(30);
    expect(sorted[2].distance).toBeUndefined();
  });

  it("looks for BMW's trim, not its series, in the Model list", () => {
    const bmw = {
      ...camry,
      make: "BMW",
      model: "4 Series",
      trim: "430i xDrive",
    };
    expect(pickerModel(bmw)).toBe("430i");
    expect(pickerModel(camry)).toBe("Camry");
  });

  it("names a listing without repeating its trim", () => {
    expect(foundTitle(camry)).toBe("2019 Toyota Camry SE");
    expect(
      foundTitle({
        ...camry,
        make: "BMW",
        model: "430i xDrive",
        trim: "430i xDrive",
      }),
    ).toBe("2019 BMW 430i xDrive");
  });

  it("names the dealer, town and distance", () => {
    expect(dealerLine(camry)).toBe(
      "Example Toyota · Lafayette, IN · 3 mi away",
    );
    expect(dealerLine({ ...camry, dealerName: undefined, distance: 0.4 })).toBe(
      "Dealer not listed · Lafayette, IN · under 1 mi away",
    );
  });

  it("gets a photo for a car added by hand, and none when the server has none", async () => {
    let asked = "";
    const server = (async (url: string) => {
      asked = url;
      return Response.json({ photo: "https://photos.example/330i.jpg" });
    }) as typeof fetch;
    expect(
      await fetchCarPhoto({ make: "BMW", model: "330i", year: 2019 }, server),
    ).toBe("https://photos.example/330i.jpg");
    expect(asked).toBe("./api/car-photo?make=BMW&model=330i&year=2019");
    const none = (async () => Response.json({ photo: null })) as typeof fetch;
    expect(
      await fetchCarPhoto({ make: "BMW", model: "330i", year: 2019 }, none),
    ).toBeUndefined();
    const pagesHost = (async () =>
      new Response("<!doctype html>", { status: 404 })) as typeof fetch;
    expect(
      await fetchCarPhoto(
        { make: "BMW", model: "330i", year: 2019 },
        pagesHost,
      ),
    ).toBeUndefined();
  });

  it("says live dealer listings are coming soon on a copy without CarPick's server", async () => {
    const pagesHost = (async () =>
      new Response("<!doctype html>", {
        status: 404,
        headers: { "Content-Type": "text/html" },
      })) as typeof fetch;
    const result = await searchCars(
      { make: "Toyota", model: "Camry", zip: "47901", radius: 25, start: 0 },
      pagesHost,
    );
    expect(result).toEqual({ error: "Live dealer listings are coming soon." });
  });

  it("sends the ZIP's spot with a Cardog search, and only then", async () => {
    const asked: string[] = [];
    const server = (async (url: string) => {
      asked.push(url);
      return new Response(JSON.stringify({ total: 0, more: false, cars: [] }), {
        headers: { "Content-Type": "application/json" },
      });
    }) as unknown as typeof fetch;
    const search = {
      make: "Toyota",
      model: "Camry",
      zip: "47901",
      radius: 25,
      start: 0,
    };
    await searchCars(search, server);
    await searchCars(
      { ...search, at: { lat: 40.41672, lon: -86.87531 } },
      server,
    );
    expect(asked[0]).not.toContain("lat=");
    expect(asked[1]).toContain("lat=40.4167&lng=-86.8753");
  });

  it("says how long Cardog has seen a listing", () => {
    expect(dealerLine({ ...camry, daysListed: 5 })).toBe(
      `${dealerLine(camry)} · listed 5 days ago`,
    );
    expect(dealerLine({ ...camry, daysListed: 1 })).toContain(
      "listed 1 day ago",
    );
    expect(dealerLine({ ...camry, daysListed: 0 })).toContain("listed today");
  });
});

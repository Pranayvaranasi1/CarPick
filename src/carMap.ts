import L from "leaflet";
import "leaflet/dist/leaflet.css";
import type { Deal } from "./dealRating";
import { formatPrice } from "./format";
import type { Listing } from "./listing";
import { stackPositions } from "./pinLayout";

// OpenStreetMap's own map tiles: free with no key, as long as the credit stays visible.
const TILE_URL = "https://tile.openstreetmap.org/{z}/{x}/{y}.png";
const TILE_ATTRIBUTION =
  '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors';
/** Close enough to see the town when only one car is on the map. */
const SINGLE_PIN_ZOOM = 11;
const MAX_FIT_ZOOM = 12;
/** How far each extra pin at the same spot sits above the one below it, in pixels. */
const STACK_STEP_PX = 26;

export interface MappedCar {
  listing: Listing;
  deal: Deal | undefined;
}

/** A map of saved cars, each shown as a pin labeled with its price. */
export class CarMap {
  private map: L.Map | null = null;
  private readonly pins = L.layerGroup();
  /** Each car's pin, by listing id, so a card can point at its pin. */
  private markers = new Map<string, L.Marker>();
  /** The cars and places the map was last zoomed to, so redrawing them unchanged doesn't move it. */
  private fittedPins = "";

  constructor(
    private readonly container: HTMLElement,
    /** Called with the car's id when its pin is clicked. */
    private readonly onPinClick: (id: string) => void,
  ) {}

  /** Draws a pin for each car that has a location, and zooms to fit them when the set of cars changes. */
  show(cars: MappedCar[]): void {
    const placed = cars.filter((car) => car.listing.location !== undefined);
    const map = this.ensureMap();
    // The map's size may have changed while it was hidden.
    map.invalidateSize();
    this.pins.clearLayers();
    const stack = stackPositions(placed.map((car) => car.listing));
    this.markers = new Map(
      placed.map((car) => {
        const marker = pricePin(car, stack.get(car.listing.id)!).on(
          "click",
          () => this.onPinClick(car.listing.id),
        );
        this.pins.addLayer(marker);
        return [car.listing.id, marker];
      }),
    );

    // Includes each spot, so moving a car to another city re-zooms to show it.
    const pinKey = placed
      .map(
        ({ listing }) =>
          `${listing.id}@${listing.location!.lat},${listing.location!.lon}`,
      )
      .join(";");
    if (pinKey === this.fittedPins || placed.length === 0) return;
    this.fittedPins = pinKey;
    const points = placed.map((car) =>
      L.latLng(car.listing.location!.lat, car.listing.location!.lon),
    );
    // Jump straight there, so typing a search doesn't send the map swooping around.
    if (points.length === 1)
      map.setView(points[0], SINGLE_PIN_ZOOM, { animate: false });
    else
      map.fitBounds(L.latLngBounds(points), {
        padding: [40, 40],
        maxZoom: MAX_FIT_ZOOM,
        animate: false,
      });
  }

  /** Centers the map on one car's pin and opens its popup. */
  focusCar(id: string): void {
    const marker = this.markers.get(id);
    if (marker === undefined || this.map === null) return;
    this.map.setView(
      marker.getLatLng(),
      Math.max(this.map.getZoom(), SINGLE_PIN_ZOOM),
      { animate: false },
    );
    marker.openPopup();
  }

  private ensureMap(): L.Map {
    if (this.map) return this.map;
    this.map = L.map(this.container, { scrollWheelZoom: false });
    L.tileLayer(TILE_URL, {
      attribution: TILE_ATTRIBUTION,
      maxZoom: 19,
    }).addTo(this.map);
    this.pins.addTo(this.map);
    return this.map;
  }
}

function pricePin(
  { listing, deal }: MappedCar,
  stackPosition: number,
): L.Marker {
  const label = document.createElement("span");
  label.className = `price-pin-label deal-${deal?.rating ?? "none"}`;
  if (stackPosition > 0) {
    // Only the bottom pin keeps its pointer, which marks the shared spot.
    label.classList.add("price-pin-stacked");
    label.style.bottom = `${6 + stackPosition * STACK_STEP_PX}px`;
  }
  label.textContent = formatPrice(listing.price);
  const icon = L.divIcon({
    className: "price-pin",
    html: label,
    // Anchored at the bottom middle, where the label's pointer touches the map.
    iconSize: [0, 0],
    iconAnchor: [0, 0],
  });
  const { lat, lon } = listing.location!;
  return L.marker([lat, lon], {
    icon,
    title: `${listing.title}, ${formatPrice(listing.price)}${deal ? `, ${deal.label}` : ""}`,
    keyboard: true,
  }).bindPopup(pinPopup(listing, deal));
}

function pinPopup(listing: Listing, deal: Deal | undefined): HTMLElement {
  const popup = document.createElement("div");
  popup.className = "pin-popup";
  const title = document.createElement("strong");
  title.textContent = listing.title;
  const price = document.createElement("span");
  price.className = "pin-popup-price";
  price.textContent = formatPrice(listing.price);
  const place = document.createElement("span");
  place.textContent = listing.location!.label;
  popup.append(title, price, place);
  if (deal) {
    const rating = document.createElement("span");
    rating.className = `pin-popup-deal deal-${deal.rating}`;
    rating.textContent = `${deal.label} · ${deal.score}/100`;
    popup.append(rating);
  }
  return popup;
}

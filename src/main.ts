// First, so a log in or sign out finishes before anything else reads saved data.
import { switchAndReload } from "./accountSwitch";
import "./style.css";
import { badgesFor } from "./badges";
import { bodyTypeIcon } from "./bodyTypeIcons";
import {
  BODY_TYPE_NAMES,
  BODY_TYPES,
  isBodyType,
  type BodyType,
} from "./bodyTypes";
import {
  dealRatings,
  filterByDeal,
  sortListings,
  type Deal,
  type DealRating,
  type SortOrder,
} from "./dealRating";
import { resolveLocation, withLocation } from "./carLocation";
import { CarMap } from "./carMap";
import { upgradeComparison } from "./upgrade";
import {
  DECISION_NAMES,
  parseTestDrive,
  type TestDriveInput,
} from "./testDrive";
import {
  cacheDealers,
  cachedDealers,
  DEFAULT_RADIUS_MILES,
  SERVICE_RADII,
  fetchDealers,
  MapBusyError,
  MAX_SHOPS,
  nearestConfirmed,
  noteError,
  shopFromDealer,
  type Dealer,
  type Shop,
} from "./service";
import {
  checkVin,
  fitmentNote,
  normalizeVin,
  standardFeatures,
  vinError,
  type VinCheck,
} from "./vin";
import {
  feetAndInches,
  garageFit,
  loadGarage,
  parseCarSize,
  parseGarage,
  saveGarage,
  type Garage,
} from "./garageFit";
import {
  addCustomFeature,
  confirmedMatches,
  dealbreakersFirst,
  evidenceLabel,
  featureEvidence,
  dealbreakerVerdict,
  dealerMessage,
  FEATURE_OPTIONS,
  featuresFromListing,
  fillAnswers,
  loadMustHaves,
  mustHaveStatus,
  mustHaveSummary,
  saveMustHaves,
  setAnswer,
  setDealbreaker,
  toggleMustHave,
  sourceNote,
  withoutSource,
  type Feature,
  type FeatureAnswer,
} from "./mustHaves";
import {
  cheaperOnlineWarning,
  MAX_ADD_ONS,
  parseQuote,
  quoteTotals,
  type QuoteErrors,
  type QuoteInput,
} from "./quote";
import {
  addItem,
  checklistOrDefault,
  progressText,
  removeItem,
  toggleItem,
  type ChecklistItem,
} from "./checklist";
import {
  AVERAGE_APR_SOURCE,
  AVERAGE_USED_APR,
  calculateLoan,
  sellEarly,
  DEFAULT_LOAN_MONTHS,
  LOAN_MONTHS,
  type LoanInput,
  type LoanPlan,
} from "./loan";
import { parseBudgetRange, type Budget, type QuizAnswers } from "./chooser";
import {
  ANY_YEAR,
  fetchModels,
  fetchModelsAnyYear,
  nhtsaCategories,
} from "./carModels";
import { makesFor, typesOfModel } from "./modelTypes";
import { POPULAR_MAKES } from "./carMakes";
import { setUpCarPicker } from "./carPicker";
import {
  bodyTypeFor,
  dealerLine,
  dealerLocation,
  fetchCarPhoto,
  fetchListingFacts,
  basisChanged,
  fetchMarketScores,
  marketBasis,
  foundTitle,
  isSaved,
  withFound,
  nearestFirst,
  pickerModel,
  searchCars,
  type FoundCar,
} from "./findCars";
import {
  newerYearGains,
  starText,
  modelYearsProblem,
  versionKey,
  versionKeys,
  versionTimeline,
  YEARS_AFTER,
  YEARS_BEFORE,
  type ModelYear,
} from "./modelYears";
import {
  DAY_NAMES,
  DEFAULT_TANK_GALLONS,
  describeEvery,
  describePerMonth,
  electricWeek,
  fillUps,
  loadChargeDays,
  loadDrives,
  milesByDay,
  parsePositive,
  saveChargeDays,
  saveDrives,
  TYPICAL_TANK_GALLONS,
  weeklyMiles,
  type Drive,
} from "./drives";
import {
  describeMonths,
  loadYearlyMiles,
  parseDay,
  parseWarranty,
  parseYearlyMiles,
  saveYearlyMiles,
  warrantyOutlook,
  type Warranty,
} from "./warranty";
import {
  compareWithNearby,
  DEFAULT_GAS_PRICE,
  drivingMiles,
  gettingHomeCost,
  parseAmount,
  type Delivery,
} from "./delivery";
import {
  catalogTitle,
  suggestCars,
  suggestedYear,
  typicalMileage,
  typicalPrice,
  type CatalogCar,
} from "./carSuggestions";
import {
  fetchSafetyFacts,
  safetyKey,
  safetyRows,
  type SafetyLookup,
} from "./carSafety";
import {
  fetchCarSpecs,
  fetchVersions,
  specRows,
  specsSummary,
  specsKey,
  type CarSpecs,
  type SpecsLookup,
} from "./carSpecs";
import {
  type CarFilters,
  MILEAGE_LIMITS,
  PRICE_LIMITS,
  filterByDetails,
} from "./carFilters";
import {
  filterByDistance,
  loadSearchArea,
  saveSearchArea,
} from "./distanceFilter";
import { compareListings, explainWin, type ComparisonCell } from "./compare";
import { formatMileage, formatPrice } from "./format";
import {
  CUSTOM_ALERT,
  Listing,
  type CarLocation,
  isZipCode,
  newestModelYear,
  parsePrice,
  parseTargetPrice,
  todayString,
  type ListingErrors,
  type ListingFormInput,
  type MarketScore,
  type MarketScores,
  zipCodeError,
} from "./listing";
import { loadLastLocation, saveLastLocation } from "./lastLocationStore";
import { restoreListing, withoutListing } from "./listingEdits";
import {
  distanceMiles,
  localComparison,
  NEARBY_MILES,
  SIMILAR_YEARS,
  type LocalComparison,
} from "./localDeals";
import {
  isCarLocation,
  loadListings,
  saveListings,
  watchListingsFromOtherTabs,
} from "./listingStore";
import {
  alertCheckedText,
  alertChoiceFor,
  alertTarget,
  alertTriggerText,
  type AlertChoice,
  dealerPrice,
  formatCheckedAt,
  formatShortDate,
  type DealerPrice,
  isBelowTarget,
  priceChange,
  withPriceUpdate,
} from "./priceTracking";
import type { Accounts, SignedIn } from "./account";
import { firebaseSettings, signInProviders } from "./accountRules";
import {
  accountInUse,
  markSynced,
  progressCounts,
  readSnapshot,
  shouldOfferGuest,
  syncedAt,
  syncOnOpen,
  unsavedChanges,
  type CloudCopy,
  type Snapshot,
} from "./syncRules";
import { featuresInText } from "./listingFeatures";
import {
  addSavedSearch,
  defaultSearchName,
  loadLastSearchZip,
  loadSavedSearches,
  markSeen,
  sameFilters,
  saveLastSearchZip,
  saveSavedSearches,
  type SavedSearch,
  type SearchFilters,
} from "./savedSearches";
import { modelPhotoUrl } from "./modelPhotos";
import { filterBySearch } from "./search";
import { DEFAULT_WEIGHTS, type Weights } from "./score";
import {
  SCORED_PRIORITIES,
  pickYear,
  yearRangeLabel,
  anyPriorityOn,
  filterByPriorities,
  loadPriorityFilters,
  prioritiesHideAllMessage,
  priorityRatings,
  savePriorityFilters,
  type PriorityRatings,
  type ScoredPriority,
} from "./priorityFilters";
import {
  chartLayout,
  fetchPriceMiles,
  shortNumber,
  type ChartPoint,
  type PriceMiles,
} from "./priceMiles";
import {
  cheaperBeforeRepairsNote,
  MAX_REPAIRS,
  parseInspection,
  repairTotals,
  totalAfterRepairs,
  type InspectionErrors,
  type InspectionInput,
} from "./inspection";
import { shortlistStats } from "./shortlistStats";
import {
  loadSavedTheme,
  saveTheme,
  startingTheme,
  type Theme,
} from "./themeStore";
import {
  DEALER_DATA_COMING_SOON,
  dealerDataEnabled,
  dealerExtrasMissing,
  dealerProvider,
} from "./dealerData";

/**
 * False on the hosted site until it has a dealer-data backend (VITE_DEALER_DATA=off). Then no
 * dealer search runs.
 */
const dealerSearch = dealerDataEnabled(import.meta.env);
/** Where Find cars' listings come from: auto.dev, or Cardog (VITE_DEALER_PROVIDER=cardog). */
const provider = dealerProvider(import.meta.env);
/**
 * Why the dealer extras are off (no backend, or Cardog's free plan, which only searches), or
 * undefined when they run. When off, no lookup runs on its own, so a failed check never replaces
 * a price or score saved where it worked, and no API credits are spent in the background.
 */
const extrasMissing = dealerExtrasMissing(import.meta.env);
/** True when market scores, price checks, photos and the chart run (auto.dev only). */
const dealerData = extrasMissing === undefined;

const FIELD_NAMES: (keyof ListingFormInput)[] = [
  "make",
  "model",
  "year",
  "price",
  "mileage",
  "alertDrop",
  "alertPrice",
  "location",
  "bodyType",
  "specsId",
];
const MIN_TO_COMPARE = 2;
const MAX_TO_COMPARE = 3;

const form = document.querySelector<HTMLFormElement>("#listing-form")!;
const formStatus =
  document.querySelector<HTMLParagraphElement>("#form-status")!;
const listingList = document.querySelector<HTMLUListElement>("#listing-list")!;
const emptyMessage = document.querySelector<HTMLElement>("#empty-message")!;
const workspace = document.querySelector<HTMLDivElement>("#workspace")!;
const stats = document.querySelector<HTMLUListElement>("#stats")!;
const resultsSummary =
  document.querySelector<HTMLParagraphElement>("#results-summary")!;
const dealFilter = document.querySelector<HTMLFieldSetElement>("#deal-filter")!;
const noMatches = document.querySelector<HTMLDivElement>("#no-matches")!;
const searchInput = document.querySelector<HTMLInputElement>("#car-search")!;
const typeFilter = document.querySelector<HTMLSelectElement>("#type-filter")!;
const priceFilter = document.querySelector<HTMLSelectElement>("#price-filter")!;
const mileageFilter =
  document.querySelector<HTMLSelectElement>("#mileage-filter")!;
const alertDropSelect =
  document.querySelector<HTMLSelectElement>("#alertDrop")!;
const alertPriceInput =
  document.querySelector<HTMLInputElement>("#alertPrice")!;
const distanceSelect = document.querySelector<HTMLSelectElement>("#distance")!;
const homeZipInput = document.querySelector<HTMLInputElement>("#home-zip")!;
const distanceStatus =
  document.querySelector<HTMLParagraphElement>("#distance-status")!;
const bodyTypeSelect = document.querySelector<HTMLSelectElement>("#bodyType")!;
const typeTiles = document.querySelector<HTMLUListElement>("#type-tiles")!;
const locationInput = document.querySelector<HTMLInputElement>("#location")!;
const priceInput = document.querySelector<HTMLInputElement>("#price")!;
const mileageInput = document.querySelector<HTMLInputElement>("#mileage")!;
const modelPreview = document.querySelector<HTMLElement>("#model-preview")!;
const modelPreviewImage = document.querySelector<HTMLImageElement>(
  "#model-preview-image",
)!;
const mapPanel = document.querySelector<HTMLElement>("#map-panel")!;
const mapNote = document.querySelector<HTMLParagraphElement>("#map-note")!;
const saveCarButton = form.querySelector<HTMLButtonElement>(
  "button[type=submit]",
)!;
const compareTray =
  document.querySelector<HTMLDivElement>("#compare-controls")!;
// The page leaves this much room at the bottom so the tray never covers the last cards. On a
// phone the tray's summary wraps onto more lines, so it follows the tray's real height.
function makeRoomForTray(): void {
  if (compareTray.offsetHeight > 0)
    document.body.style.setProperty(
      "--compare-tray-height",
      `${compareTray.offsetHeight}px`,
    );
}
// Its words change with each pick (renderSelection), and its width when the phone turns.
new ResizeObserver(makeRoomForTray).observe(compareTray);
const clearCompareButton = document.querySelector<HTMLButtonElement>(
  "#clear-compare-button",
)!;
const sortOrder = document.querySelector<HTMLSelectElement>("#sort-order")!;
const compareButton =
  document.querySelector<HTMLButtonElement>("#compare-button")!;
const compareHint =
  document.querySelector<HTMLParagraphElement>("#compare-hint")!;
const comparisonSection = document.querySelector<HTMLElement>(
  "#comparison-section",
)!;
const comparisonTable =
  document.querySelector<HTMLTableElement>("#comparison-table")!;
const scoreHint = document.querySelector<HTMLParagraphElement>("#score-hint")!;
const winner = document.querySelector<HTMLDivElement>("#winner")!;
const winnerLabel = document.querySelector<HTMLSpanElement>("#winner-label")!;
const winnerName = document.querySelector<HTMLElement>("#winner-name")!;
const winnerScore = document.querySelector<HTMLSpanElement>("#winner-score")!;
const winnerWhy = document.querySelector<HTMLParagraphElement>("#winner-why")!;
const addPage = document.querySelector<HTMLElement>("#add-page")!;
const hero = document.querySelector<HTMLElement>("#hero")!;
const dashboard = document.querySelector<HTMLElement>("#dashboard")!;
const openAddButton =
  document.querySelector<HTMLButtonElement>("#open-add-button")!;
const navCount = document.querySelector<HTMLSpanElement>("#nav-count")!;
const toast = document.querySelector<HTMLDivElement>("#toast")!;
const toastMessage = document.querySelector<HTMLSpanElement>("#toast-message")!;
const toastUndo = document.querySelector<HTMLButtonElement>("#toast-undo")!;
const priceAlert = document.querySelector<HTMLDivElement>("#price-alert")!;
const priceDialog = document.querySelector<HTMLDialogElement>("#price-dialog")!;
const priceForm = document.querySelector<HTMLFormElement>("#price-form")!;
const newPriceInput = document.querySelector<HTMLInputElement>("#newPrice")!;
const newTargetInput =
  document.querySelector<HTMLInputElement>("#newTargetPrice")!;
const newLocationInput =
  document.querySelector<HTMLInputElement>("#newLocation")!;
const savePriceButton = priceForm.querySelector<HTMLButtonElement>(
  "button[type=submit]",
)!;
const priceStatus =
  document.querySelector<HTMLParagraphElement>("#price-status")!;
const priceHistoryList = document.querySelector<HTMLOListElement>(
  "#price-history-list",
)!;

const TOAST_MS = 8000;

/** Whether the user chose the Type in Add a car, so picking a model won't overwrite it. */
let bodyTypeChosenByUser = false;
const carPicker = setUpCarPicker(() =>
  // Only a type the user picked narrows the lists; one filled in from the model doesn't.
  bodyTypeChosenByUser && isBodyType(bodyTypeSelect.value)
    ? bodyTypeSelect.value
    : undefined,
);
/** The shortlist as cards or on a map, from the List | Map switch. */
let viewMode: "list" | "map" = "list";
const carMap = new CarMap(
  document.querySelector<HTMLDivElement>("#car-map")!,
  // In List view a pin finds its card; in Map view its popup tells about the car.
  (id) => {
    if (viewMode === "list") highlightCard(id);
  },
);
/** Where the user's last car was, so Add a car can start there. */
let lastLocation = loadLastLocation();
/** The saved cars: a guest's, or the signed-in account's copy (see syncRules). */
let listings = loadListings();
/** How far from the user's ZIP to show cars; set beside the search box. */
const searchArea = loadSearchArea();
/** Counts ZIP lookups so a slow answer for an old ZIP can't overwrite a newer one. */
let latestAreaRequest = 0;
const selectedIds = new Set<string>();
/** Deal ratings ticked in the sidebar filter; none ticked shows every car. */
const shownRatings = new Set<DealRating>();
let comparedListings: Listing[] = [];
const specsField = document.querySelector<HTMLDivElement>("#specs-field")!;
const specsSelect = document.querySelector<HTMLSelectElement>("#specsId")!;
const specsNote =
  document.querySelector<HTMLParagraphElement>("#specsId-note")!;
/** fueleconomy.gov specs, by car and version, so each is fetched once per visit. */
const specsLookups = new Map<string, SpecsLookup>();
const specsRequests = new Map<string, Promise<CarSpecs[]>>();
/** The car whose Version list is showing in Add a car, so it's only reloaded when the car changes. */
let versionsShownFor = "";
/** Counts Version list loads, so an older, slower answer can't replace a newer one. */
let versionsRequest = 0;
const SERVICE_HOME_KEY = "carpick.service-home";
const SERVICE_RADIUS_KEY = "carpick.service-radius";
/** Where service distances are measured from: a ZIP the user picks, or their search ZIP. */
let serviceHome: CarLocation | null = loadServiceHome();
/** The user's garage size, entered once in any car's Specs tab. */
let garage: Garage | null = loadGarage();
/** The features the user wants, picked in the sidebar and shared by every car. */
let mustHaves: Feature[] = loadMustHaves();
/** Whether the Specs part of the comparison table is open. */
let comparisonSpecsOpen = false;

/** NHTSA safety ratings and recalls, by year, make and model, so each is fetched once per visit. */
const safetyLookups = new Map<string, SafetyLookup>();
const themeSwitch = document.querySelector<HTMLButtonElement>("#theme-switch")!;

/** Shows the appearance on the page and sets the switch to match. */
function applyTheme(theme: Theme): void {
  document.documentElement.dataset.theme = theme;
  themeSwitch.setAttribute("aria-checked", String(theme === "dark"));
}

const deviceDarkQuery = matchMedia("(prefers-color-scheme: dark)");
applyTheme(startingTheme(loadSavedTheme(), deviceDarkQuery.matches));
// Until the user picks with the switch, follow the device if its setting changes.
deviceDarkQuery.addEventListener("change", () => {
  if (loadSavedTheme() === undefined) {
    applyTheme(startingTheme(undefined, deviceDarkQuery.matches));
  }
});
themeSwitch.addEventListener("click", () => {
  const theme: Theme =
    document.documentElement.dataset.theme === "dark" ? "light" : "dark";
  applyTheme(theme);
  saveTheme(theme);
});

/** The deal score's weights: fixed, since the priority sliders now filter the cars instead. */
const weights = DEFAULT_WEIGHTS;
/** Each priority's on/off switch and "at least" number, from the sidebar. */
const priorityFilters = loadPriorityFilters();

/** The most recently removed car, kept so Undo can put it back. */
let lastRemoved: {
  listing: Listing;
  index: number;
  wasSelected: boolean;
} | null = null;
let toastTimer: ReturnType<typeof setTimeout> | undefined;
/** The car open in the Price & location dialog. */
let pricedListing: Listing | null = null;

function renderListings(): void {
  const hasCars = listings.length > 0;
  document.body.classList.toggle("has-cars", hasCars);
  emptyMessage.hidden = hasCars;
  workspace.hidden = !hasCars;
  navCount.textContent = String(listings.length);
  setText(
    "#title-count",
    hasCars
      ? `${listings.length} ${listings.length === 1 ? "car" : "cars"}`
      : "",
  );
  const deals = dealRatings(listings, weights);
  renderStats(deals);
  renderDealFilter(deals);
  renderPriceAlert();

  const searched = filterBySearch(
    filterByDeal(
      sortListings(listings, sortOrder.value as SortOrder, deals),
      deals,
      shownRatings,
    ),
    searchInput.value,
  );
  const filters = currentFilters();
  const detailed = filterByDetails(searched, filters);
  for (const select of [typeFilter, priceFilter, mileageFilter, distanceSelect])
    select.classList.toggle("is-active", select.value !== "");
  const area = activeSearchArea();
  const byDistance = area
    ? filterByDistance(detailed, area.home, area.miles)
    : null;
  const ratings = priorityRatings(listings);
  const beforeMustHaves = filterByPriorities(
    byDistance ? byDistance.nearby : detailed,
    ratings,
    priorityFilters,
  );
  // Each picked must-have shows only cars confirmed to have it.
  const shown = confirmedMatches(beforeMustHaves, mustHaves);
  renderHiddenByMustHaves(
    beforeMustHaves.filter((listing) => !shown.includes(listing)),
  );
  if (area && distanceStatus.dataset.busy !== "true")
    distanceStatus.textContent =
      byDistance!.withoutLocation === 0
        ? ""
        : `${byDistance!.withoutLocation} saved ${byDistance!.withoutLocation === 1 ? "car has" : "cars have"} no ZIP code, so ${byDistance!.withoutLocation === 1 ? "it's" : "they're"} hidden. Edit ${byDistance!.withoutLocation === 1 ? "it" : "them"} to add one.`;
  listingList.replaceChildren(
    ...shown.map((listing) =>
      carCard(listing, deals?.get(listing.id), ratings.get(listing.id)),
    ),
  );
  noMatches.hidden = !hasCars || shown.length > 0;
  setText(
    "#no-matches-text",
    searchInput.value.trim() !== ""
      ? `No saved cars match “${searchInput.value.trim()}”.`
      : area ||
          filters.type !== null ||
          filters.maxPrice !== null ||
          filters.maxMileage !== null
        ? "No saved cars match these filters. Try a wider price, mileage or distance."
        : anyPriorityOn(priorityFilters)
          ? prioritiesHideAllMessage(priorityFilters, extrasMissing)
          : mustHaves.length > 0
            ? `No saved car is confirmed to have ${mustHaveNames()} yet. Mark ${mustHaves.length === 1 ? "it" : "them"} Has it in a car's Details → Checklist (or paste its dealer listing there), or unpick ${mustHaves.length === 1 ? "it" : "one"} under Your must-haves.`
            : "No cars match the deal ratings you picked.",
  );
  renderMap(shown, deals);
  // The count is beside the title; this only says when filters hide some.
  resultsSummary.textContent =
    shown.length === listings.length
      ? ""
      : `Showing ${shown.length} of ${listings.length} saved cars`;
  listingList.hidden = viewMode === "map";
  renderActiveFilters();
  // The comparison uses the cards' scores, which shift whenever any saved car changes.
  if (comparedListings.length > 0 && !comparisonSection.hidden)
    renderComparison();
  renderSelection();
}

/**
 * Under the cars: the ones a must-have hides because they aren't confirmed to have it yet,
 * each with a button to open its checklist, since a hidden car's card can't be clicked.
 */
function renderHiddenByMustHaves(hidden: readonly Listing[]): void {
  const box = document.querySelector<HTMLDivElement>("#must-hidden")!;
  box.hidden = hidden.length === 0;
  if (hidden.length === 0) {
    box.replaceChildren();
    return;
  }
  const list = document.createElement("ul");
  list.append(
    ...hidden.map((listing) => {
      const missing = mustHaves.filter(
        (feature) => listing.features?.[feature.id] !== "yes",
      );
      const button = document.createElement("button");
      button.type = "button";
      button.className = "button-secondary must-hidden-open";
      button.textContent = "Open checklist";
      button.setAttribute(
        "aria-label",
        `Open the ${listing.title}'s checklist`,
      );
      button.addEventListener("click", () => openDetails(listing, "checklist"));
      const item = document.createElement("li");
      item.append(
        textElement("span", "must-hidden-car", listing.title),
        textElement(
          "span",
          "must-hidden-why",
          missing
            .map(
              (feature) =>
                `${feature.label}: ${listing.features?.[feature.id] === "no" ? "Doesn't" : "Not sure"}`,
            )
            .join(" · "),
        ),
        button,
      );
      return item;
    }),
  );
  box.replaceChildren(
    textElement(
      "p",
      "must-hidden-title",
      `Hidden by your must-haves (${hidden.length})`,
    ),
    list,
  );
}

/** One filter that's on, as a chip: what it is, and how to turn just it off. */
interface ActiveFilter {
  label: string;
  clear: () => void;
}

/** Every filter that's on, from the search box to the must-haves, each clearable alone. */
function activeFilters(): ActiveFilter[] {
  const chips: ActiveFilter[] = [];
  const search = searchInput.value.trim();
  if (search)
    chips.push({ label: `“${search}”`, clear: () => (searchInput.value = "") });
  for (const select of [typeFilter, priceFilter, mileageFilter])
    if (select.value !== "")
      chips.push({
        label: select.selectedOptions[0]?.textContent ?? select.value,
        clear: () => (select.value = ""),
      });
  if (distanceSelect.value !== "")
    chips.push({
      label: `${distanceSelect.selectedOptions[0]?.textContent} of ${homeZipInput.value.trim() || "your ZIP"}`,
      clear: () => {
        distanceSelect.value = "";
        void updateSearchArea();
      },
    });
  for (const rating of shownRatings)
    chips.push({
      label: `${rating[0].toUpperCase()}${rating.slice(1)} deals`,
      clear: () => {
        shownRatings.delete(rating);
        const box = dealFilter.querySelector<HTMLInputElement>(
          `input[value="${rating}"]`,
        );
        if (box) box.checked = false;
      },
    });
  for (const name of SCORED_PRIORITIES)
    if (priorityFilters[name].on)
      chips.push({
        label: `${FACTOR_LABELS[name]} score ${priorityFilters[name].min}+`,
        clear: () => {
          priorityFilters[name].on = false;
          savePriorityFilters(priorityFilters);
          showPriorityControls();
        },
      });
  if (priorityFilters.year.from !== null || priorityFilters.year.to !== null)
    chips.push({
      label: yearRangeLabel(priorityFilters.year),
      clear: () => {
        priorityFilters.year = { from: null, to: null };
        savePriorityFilters(priorityFilters);
        showPriorityControls();
      },
    });
  for (const feature of mustHaves)
    chips.push({
      label: `Has ${feature.label}`,
      clear: () => changeMustHaves(toggleMustHave(mustHaves, feature)),
    });
  return chips;
}

/** The chips under the search bar, and the count on the Filters button. */
function renderActiveFilters(): void {
  const chips = activeFilters();
  const box = document.querySelector<HTMLDivElement>("#active-filters")!;
  box.hidden = chips.length === 0;
  const count = document.querySelector<HTMLSpanElement>("#filters-count")!;
  count.hidden = chips.length === 0;
  count.textContent = String(chips.length);
  filtersToggle.setAttribute(
    "aria-label",
    chips.length === 0 ? "Filters" : `Filters, ${chips.length} on`,
  );
  document.querySelector("#active-filter-list")!.replaceChildren(
    ...chips.map((chip) => {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "filter-chip";
      button.setAttribute("aria-label", `Remove filter: ${chip.label}`);
      button.append(
        textElement("span", "", chip.label),
        textElement("span", "filter-chip-x", "×"),
      );
      button.addEventListener("click", () => {
        chip.clear();
        renderListings();
        // Keep the keyboard on the chips after one goes away.
        document
          .querySelector<HTMLButtonElement>(
            "#active-filter-list .filter-chip, #clear-all-filters",
          )
          ?.focus();
      });
      const item = document.createElement("li");
      item.append(button);
      return item;
    }),
  );
}

/** "Heated seats", "Heated seats and AWD" or "Heated seats, AWD and Sunroof". */
function mustHaveNames(): string {
  const names = mustHaves.map((feature) => feature.label);
  return names.length <= 1
    ? (names[0] ?? "")
    : `${names.slice(0, -1).join(", ")} and ${names[names.length - 1]}`;
}

/** The Type, Price and Miles picked in the filter bar. */
function currentFilters(): CarFilters {
  const type = typeFilter.value;
  return {
    type: isBodyType(type) ? type : null,
    maxPrice: Number(priceFilter.value) || null,
    maxMileage: Number(mileageFilter.value) || null,
  };
}

/** Fills the filter bar's Type, Price and Miles lists. */
function setUpFilterBar(): void {
  typeFilter.replaceChildren(
    new Option("Any type", ""),
    ...BODY_TYPES.map((type) => new Option(BODY_TYPE_NAMES[type].many, type)),
  );
  priceFilter.replaceChildren(
    new Option("Any price", ""),
    ...PRICE_LIMITS.map(
      (limit) => new Option(`Under ${formatPrice(limit)}`, String(limit)),
    ),
  );
  mileageFilter.replaceChildren(
    new Option("Any mileage", ""),
    ...MILEAGE_LIMITS.map(
      (limit) => new Option(`Under ${formatMileage(limit)}`, String(limit)),
    ),
  );
  for (const select of [typeFilter, priceFilter, mileageFilter])
    select.addEventListener("change", renderListings);
}

/** Resets the search, every filter and the deal checkboxes, so every saved car shows. */
function clearAllFilters(): void {
  shownRatings.clear();
  for (const checkbox of dealFilter.querySelectorAll<HTMLInputElement>(
    "input[type=checkbox]",
  ))
    checkbox.checked = false;
  searchInput.value = "";
  typeFilter.value = "";
  priceFilter.value = "";
  mileageFilter.value = "";
  distanceSelect.value = "";
  turnOffPriorities();
  // Must-haves filter too, so showing every car unpicks them.
  if (mustHaves.length > 0) changeMustHaves([]);
  void updateSearchArea();
}

/** The distance filter, when a distance is picked and the ZIP beside it has been found. */
function activeSearchArea(): { miles: number; home: CarLocation } | null {
  const { miles, home } = searchArea;
  if (miles === null || home === undefined) return null;
  return home.label === homeZipInput.value.trim() ? { miles, home } : null;
}

/** Reads the distance picker, finds a new ZIP on the map, and redraws the shortlist. */
async function updateSearchArea(): Promise<void> {
  const request = ++latestAreaRequest;
  searchArea.miles = Number(distanceSelect.value) || null;
  const zip = homeZipInput.value.trim();
  delete distanceStatus.dataset.busy;
  distanceStatus.textContent = "";
  if (searchArea.miles !== null && !isZipCode(zip))
    distanceStatus.textContent =
      "Enter your 5-digit ZIP code to see cars near you.";
  else if (isZipCode(zip) && searchArea.home?.label !== zip) {
    distanceStatus.dataset.busy = "true";
    distanceStatus.textContent = `Finding ${zip} on the map…`;
    const resolved = await resolveLocation(zip, undefined);
    if (request !== latestAreaRequest) return;
    delete distanceStatus.dataset.busy;
    if ("error" in resolved) distanceStatus.textContent = resolved.error;
    else {
      searchArea.home = resolved.location;
      distanceStatus.textContent = "";
    }
  }
  saveSearchArea(searchArea);
  renderListings();
}

/** Shows the box for typing an alert price only while Custom amount is picked. */
function showCustomAlert(): void {
  alertPriceInput.hidden = alertDropSelect.value !== CUSTOM_ALERT;
}

/**
 * The type tiles on the Add a car page. Pressing one sets the form's Type, and the tile
 * matching the Type stays highlighted, whether it was set by a tile or the dropdown.
 */
function renderBrowse(): void {
  typeTiles.replaceChildren(
    ...BODY_TYPES.map((type) =>
      listItem(
        typeTile(type, bodyTypeSelect.value === type, () =>
          chooseBodyType(type),
        ),
      ),
    ),
  );
}

/** One of the 8 type tiles (Pickups, SUVs, …), pressed when it's the picked type. */
function typeTile(
  type: BodyType,
  pressed: boolean,
  onPick: () => void,
): HTMLButtonElement {
  const tile = document.createElement("button");
  tile.type = "button";
  tile.className = "type-tile";
  tile.setAttribute("aria-pressed", String(pressed));
  tile.append(
    bodyTypeIcon(type),
    textElement("span", "type-tile-label", BODY_TYPE_NAMES[type].many),
  );
  tile.addEventListener("click", onPick);
  return tile;
}

/** Sets the Type from a pressed tile (or clears it when that tile was already pressed). */
function chooseBodyType(type: BodyType): void {
  bodyTypeSelect.value = bodyTypeSelect.value === type ? "" : type;
  bodyTypeChosenByUser = bodyTypeSelect.value !== "";
  renderBrowse();
  carPicker.refreshModels();
  // The dealer search comes right after the type, narrowed to it like the form below.
  addSearchCar.refresh();
  addSearch.redraw();
  addSearchCar.focus();
}

function listItem(content: HTMLElement): HTMLLIElement {
  const item = document.createElement("li");
  item.append(content);
  return item;
}

/** Fills in the Type from the chosen model, unless the user already picked one. */
function suggestBodyType(): void {
  if (bodyTypeChosenByUser) return;
  const { year, make, model } = carPicker.read();
  const types = typesOfModel(make, model, nhtsaCategories(make, year, model));
  // A model that comes in several types, like a Civic sedan or coupe, is left for the user.
  bodyTypeSelect.value = types.length === 1 ? types[0] : "";
}

/** Pins the cars currently shown on the map, and says which ones couldn't be placed. */
function renderMap(shown: Listing[], deals: Map<string, Deal> | null): void {
  const placed = shown.filter((listing) => listing.location !== undefined);
  mapPanel.hidden = viewMode !== "map";
  if (mapPanel.hidden) return;
  if (!listings.some((listing) => listing.location)) {
    mapNote.textContent =
      "None of your cars has a ZIP code yet, so there's nothing to pin. Edit a car to add one.";
    return;
  }
  carMap.show(
    shown.map((listing) => ({ listing, deal: deals?.get(listing.id) })),
  );
  const unplaced = shown.length - placed.length;
  mapNote.textContent =
    unplaced === 0
      ? ""
      : `${unplaced} ${unplaced === 1 ? "car isn't" : "cars aren't"} on the map because ${unplaced === 1 ? "it has" : "they have"} no location.`;
}

/** The summary tiles above the results: count, price range, average mileage, top pick. */
function renderStats(deals: Map<string, Deal> | null): void {
  const summary = shortlistStats(listings, deals);
  // With one car, the price range, average and top pick say nothing the card doesn't.
  stats.hidden = summary === null || summary.count < 2;
  if (summary === null) return;
  setText("#stat-count", String(summary.count));
  setText(
    "#stat-price",
    summary.lowestPrice === summary.highestPrice
      ? formatPrice(summary.lowestPrice)
      : `${formatPrice(summary.lowestPrice)} to ${formatPrice(summary.highestPrice)}`,
  );
  setText("#stat-mileage", formatMileage(summary.averageMileage));
  setText("#stat-top", summary.topPick?.listing.title ?? "Not yet");
  setText(
    "#stat-top-note",
    summary.topPick
      ? `Scores ${summary.topPick.score} out of 100`
      : "Save at least two cars to rank them",
  );
}

/** The banner naming every car whose price is under the target the user set. */
function renderPriceAlert(): void {
  const alerted = listings.filter(
    (listing) => listing.targetPrice !== undefined,
  );
  priceAlert.hidden = alerted.length === 0;
  if (alerted.length === 0) return;
  const checks = alerted
    .map((listing) => listing.priceCheck?.checkedAt)
    .filter((when): when is string => when !== undefined)
    .sort();
  const last = checks[checks.length - 1];
  setText(
    "#price-alert-when",
    !dealerData
      ? `${extrasMissing} Until then, alerts compare each car's saved price.`
      : checkingPrices
        ? "Checking each car's dealer listing…"
        : `Checks when you open CarPick${last ? ` · last checked ${formatCheckedAt(last)}` : ""}`,
  );
  checkPricesButton.hidden = !dealerData;
  checkPricesButton.disabled = checkingPrices;
  // Dealer markdowns first, then cars whose saved price is under the alert.
  const drops = alerted.flatMap((listing) => {
    const dealer = dealerPrice(listing);
    if (dealer?.kind === "drop")
      return [
        `${listing.title}: ${formatPrice(dealer.was)} → ${formatPrice(dealer.now)}`,
      ];
    if (isBelowTarget(listing))
      return [
        `${listing.title} at ${formatPrice(listing.price)} (alert ${formatPrice(listing.targetPrice!)})`,
      ];
    return [];
  });
  setText(
    "#price-alert-title",
    drops.length === 0
      ? `No price drops yet on ${alerted.length === 1 ? "your car" : `your ${alerted.length} cars`} with an alert.`
      : drops.length === 1
        ? "1 car dropped to your alert price:"
        : `${drops.length} cars dropped to your alert price:`,
  );
  setText("#price-alert-cars", drops.join(", "));
}

/** True while CarPick is asking each alerted car's dealer listing for its price. */
let checkingPrices = false;
const checkPricesButton =
  document.querySelector<HTMLButtonElement>("#check-prices")!;

/**
 * Checks the asking price on each alerted car's own dealer listing (found by its VIN) and
 * saves it with the car. A car with no VIN, a listing that's gone, or an answer that
 * doesn't come back is saved as unavailable.
 */
async function checkDealerPrices(): Promise<void> {
  if (checkingPrices || !dealerData) return;
  const alerted = listings.filter(
    (listing) => listing.targetPrice !== undefined,
  );
  if (alerted.length === 0) return;
  checkingPrices = true;
  renderPriceAlert();
  for (const car of alerted) {
    const vin = carVin(car);
    const facts = vin ? await fetchListingFacts(vin) : undefined;
    const price = facts?.listed && facts.price ? facts.price : null;
    const checkedAt = new Date().toISOString();
    listings = listings.map((listing) =>
      listing.id === car.id
        ? listing.with({ priceCheck: { price, checkedAt } })
        : listing,
    );
  }
  checkingPrices = false;
  saveListings(listings);
  renderListings();
}

checkPricesButton.addEventListener("click", () => void checkDealerPrices());

/** Shows how many cars have each rating, and hides the filter until there are ratings. */
function renderDealFilter(deals: Map<string, Deal> | null): void {
  dealFilter.hidden = deals === null;
  for (const rating of ["great", "good", "fair", "poor"] as DealRating[]) {
    const count = deals
      ? [...deals.values()].filter((deal) => deal.rating === rating).length
      : 0;
    setText(`#filter-count-${rating}`, String(count));
  }
}

function setText(selector: string, text: string): void {
  document.querySelector<HTMLElement>(selector)!.textContent = text;
}

/** A marketplace-style tile for one saved car: name, price and photo, details, deal rating, then actions. */
function carCard(
  listing: Listing,
  deal: Deal | undefined,
  ratings: PriorityRatings | undefined,
): HTMLLIElement {
  // Name with the deal badge (once there are two cars to compare), then the trim below.
  const head = document.createElement("div");
  head.className = "tile-head";
  head.append(textElement("h3", "tile-title", listing.title));
  if (deal) head.append(dealBadge(deal));
  const trim = carTrim(listing) ?? listing.found?.trim;

  const numbers = document.createElement("p");
  numbers.className = "tile-numbers";
  numbers.append(
    textElement("span", "tile-price", formatPrice(listing.price)),
    textElement("span", "tile-miles", formatMileage(listing.mileage)),
  );

  const body = document.createElement("div");
  body.className = "tile-body";
  body.append(head);
  if (trim) body.append(textElement("p", "tile-trim", trim));
  body.append(numbers, cardPlace(listing));
  if (ratings) body.append(ratingsLine(listing.id, ratings));
  if (mustHaves.length > 0) body.append(featuresList(listing));
  const pricing = priceNotes(listing);
  if (pricing) body.append(pricing);
  // Only warnings stay on the card; the rest of the progress is in Details.
  const warnings = cardStatus(listing, true);
  if (warnings.childElementCount > 0) body.append(warnings);

  const checkbox = document.createElement("input");
  checkbox.type = "checkbox";
  checkbox.className = "car-select";
  checkbox.dataset.listingId = listing.id;
  checkbox.checked = selectedIds.has(listing.id);
  checkbox.addEventListener("change", () => {
    if (checkbox.checked) selectedIds.add(listing.id);
    else selectedIds.delete(listing.id);
    renderSelection();
  });
  const compareToggle = document.createElement("label");
  compareToggle.className = "tile-compare";
  compareToggle.append(
    checkbox,
    textElement("span", "tile-compare-text", compareToggleText(checkbox)),
  );

  // With one car there's nothing to compare it with, so the button adds another instead.
  let middle: HTMLElement = compareToggle;
  if (listings.length === 1) {
    const addAnother = document.createElement("button");
    addAnother.type = "button";
    addAnother.className = "tile-compare tile-add-another";
    addAnother.textContent = "Add another car";
    addAnother.setAttribute(
      "aria-label",
      `Find cars like the ${listing.title} to compare it with`,
    );
    addAnother.addEventListener("click", () => void findSimilarCars(listing));
    middle = addAnother;
  }
  const footer = document.createElement("div");
  footer.className = "tile-footer";
  footer.append(detailsButton(listing), middle, cardMenu(listing));

  const card = document.createElement("article");
  card.className = "tile";
  card.dataset.cardId = listing.id;
  card.setAttribute("aria-label", listing.title);
  // Every card has the same photo frame, so the cards line up: its own photo, a stock one, or
  // an empty frame that says so.
  card.append(
    tilePhoto(
      listing.photoUrl ?? modelPhotoUrl(listing.make, listing.model),
      listing.title,
    ),
    body,
    footer,
  );
  const item = document.createElement("li");
  item.append(card);
  return item;
}

function tilePhoto(url: string | undefined, title: string): HTMLElement {
  const frame = document.createElement("div");
  frame.className = "tile-photo";
  const empty = () =>
    frame.replaceChildren(
      textElement("span", "tile-photo-empty", "No photo yet"),
    );
  if (url === undefined) {
    empty();
    return frame;
  }
  const image = document.createElement("img");
  image.alt = title;
  image.loading = "lazy";
  // Many photo hosts refuse requests that say which site is asking.
  image.referrerPolicy = "no-referrer";
  // A broken photo leaves the frame (and so the card) the same size.
  image.addEventListener("error", empty);
  image.src = url;
  frame.append(image);
  return frame;
}

/**
 * The car's 1–10 price and mileage scores against real listings near it, which Your priorities
 * filter on,
 * and how many listings each is based on (or that there weren't enough).
 */
function ratingsLine(listingId: string, ratings: PriorityRatings): HTMLElement {
  const box = document.createElement("div");
  box.className = "tile-scores";
  const chips = document.createElement("p");
  chips.className = "tile-ratings";
  chips.append(
    ...SCORED_PRIORITIES.map((priority) => {
      const chip = document.createElement("button");
      chip.type = "button";
      chip.className = "tile-rating";
      // Highlight the scores a priority that's on is filtering by.
      chip.classList.toggle("is-filtering", priorityFilters[priority].on);
      const score = ratings[priority]?.score;
      chip.append(
        textElement("span", "tile-rating-name", FACTOR_LABELS[priority]),
        textElement(
          "strong",
          "",
          typeof score === "number" ? String(score) : "–",
        ),
      );
      chip.setAttribute(
        "aria-label",
        `${FACTOR_LABELS[priority]} ${typeof score === "number" ? `score ${score} out of 10` : "not scored"}: why?`,
      );
      chip.addEventListener("click", () => openWhy(listingId, priority));
      return chip;
    }),
  );
  // How many listings each score is based on is in "Why this score?".
  box.append(chips);
  return box;
}

/**
 * Each picked must-have on this car: has it, doesn't or not sure, and how CarPick knows
 * (the car's checklist, its dealer listing, or its VIN).
 */
function featuresList(listing: Listing): HTMLElement {
  const list = document.createElement("ul");
  list.className = "tile-features";
  list.setAttribute("aria-label", "Your must-haves on this car");
  list.append(
    ...featureEvidence(listing, mustHaves).map((evidence) => {
      const item = document.createElement("li");
      item.className = `tile-feature is-${evidence.answer}`;
      const mark =
        evidence.answer === "yes" ? "✓" : evidence.answer === "no" ? "✗" : "?";
      const answer =
        evidence.answer === "yes"
          ? "Has it"
          : evidence.answer === "no"
            ? "Doesn't"
            : "Not sure";
      item.append(
        textElement("span", "tile-feature-mark", mark),
        textElement("span", "tile-feature-name", evidence.feature.label),
        textElement(
          "span",
          "tile-feature-source",
          evidence.source === null
            ? answer
            : `${answer} · ${evidenceLabel(evidence)}`,
        ),
      );
      return item;
    }),
  );
  return list;
}

/**
 * The small line under the price: the dealer and where the car is, with the estimated drive
 * from home, so two cars with the same name can be told apart.
 */
function cardPlace(listing: Listing): HTMLElement {
  const parts: string[] = [];
  if (listing.found?.dealer) parts.push(listing.found.dealer);
  if (listing.location) {
    // The same driving estimate as Getting it home, so the two always agree.
    const drive =
      serviceHome === null ? null : drivingMiles(listing.location, serviceHome);
    parts.push(listing.location.label);
    if (drive !== null && drive >= 1)
      parts.push(`${drive.toLocaleString("en-US")} mi drive`);
  }
  return parts.length > 0
    ? textElement("p", "tile-place", parts.join(" · "))
    : textElement("p", "tile-place is-missing", "No location yet");
}

/** The car's trim from its VIN check, or the engine of the version picked for it. */
function carTrim(listing: Listing): string | null {
  if (listing.vinCheck?.trim) return listing.vinCheck.trim;
  if (listing.specsId === undefined) return null;
  const lookup = specsLookupFor(listing, listing.specsId);
  return lookup.status === "done" && lookup.specs.length === 1
    ? lookup.specs[0].engine
    : null;
}

/** A small "Good deal · 64" badge, colored by rating. */
function dealBadge(deal: Deal): HTMLElement {
  const badge = textElement("span", `deal-badge deal-${deal.rating}`, "");
  badge.append(
    textElement("span", "deal-badge-label", deal.label),
    textElement("span", "deal-badge-score", String(deal.score)),
  );
  badge.setAttribute("aria-label", `${deal.label}, ${deal.score} out of 100`);
  return badge;
}

/** The ⋯ menu with Edit and Remove, so they're out of the way but one tap from the card. */
function cardMenu(listing: Listing): HTMLDivElement {
  const wrapper = document.createElement("div");
  wrapper.className = "card-menu";
  const toggle = document.createElement("button");
  toggle.type = "button";
  toggle.className = "card-menu-button";
  toggle.textContent = "⋯";
  toggle.setAttribute("aria-label", `More for the ${listing.title}`);
  toggle.setAttribute("aria-haspopup", "menu");
  toggle.setAttribute("aria-expanded", "false");
  const menu = document.createElement("div");
  menu.className = "card-menu-list";
  menu.setAttribute("role", "menu");
  menu.hidden = true;
  const item = (label: string, action: () => void, danger = false) => {
    const button = document.createElement("button");
    button.type = "button";
    button.setAttribute("role", "menuitem");
    button.className = danger ? "is-danger" : "";
    button.textContent = label;
    button.addEventListener("click", () => {
      closeMenu();
      action();
    });
    return button;
  };
  menu.append(
    item("Edit price, alert and location", () => openPriceDialog(listing)),
    item("Remove", () => removeCar(listing), true),
  );
  const closeMenu = () => {
    menu.hidden = true;
    toggle.setAttribute("aria-expanded", "false");
  };
  toggle.addEventListener("click", (event) => {
    event.stopPropagation();
    const opening = menu.hidden;
    closeOpenCardMenus();
    menu.hidden = !opening;
    toggle.setAttribute("aria-expanded", String(opening));
    if (opening) menu.querySelector("button")!.focus();
  });
  menu.addEventListener("keydown", (event) => {
    if (event.key === "Escape") {
      closeMenu();
      toggle.focus();
    }
  });
  wrapper.append(toggle, menu);
  return wrapper;
}

/** Closes any open ⋯ menu, as when another opens or the user clicks elsewhere. */
function closeOpenCardMenus(): void {
  for (const open of listingList.querySelectorAll<HTMLElement>(
    ".card-menu-list:not([hidden])",
  )) {
    open.hidden = true;
    open
      .parentElement!.querySelector(".card-menu-button")!
      .setAttribute("aria-expanded", "false");
  }
}
document.addEventListener("click", (event) => {
  if (!(event.target instanceof Element) || !event.target.closest(".card-menu"))
    closeOpenCardMenus();
});

/** Prices this close to the average count as "about the same". */
const SAME_PRICE_DOLLARS = 100;

/**
 * "$1,500 (11%) below nearby Civics", short enough for one line on a card. It opens
 * to say what was compared and list those cars with their prices and mileage. A plain note when nothing similar is
 * saved nearby.
 */
function localDealLine(listing: Listing, local: LocalComparison): HTMLElement {
  const count = local.comparables.length;
  if (count === 0)
    return textElement(
      "p",
      "local-deal local-deal-none",
      "No similar cars nearby yet",
    );

  const nearby =
    count === 1 ? `a nearby ${listing.model}` : `nearby ${listing.model}s`;
  const gap = Math.round(Math.abs(local.difference));
  const summary = document.createElement("summary");
  if (gap < SAME_PRICE_DOLLARS)
    summary.append(
      textElement("strong", "", "About the same"),
      ` as ${nearby}`,
    );
  else
    summary.append(
      textElement(
        "strong",
        local.difference < 0 ? "price-down" : "price-up",
        `${formatPrice(gap)} (${percentText(local.percent)}) ${local.difference < 0 ? "below" : "above"}`,
      ),
      ` ${nearby}`,
    );

  const explanation = textElement(
    "p",
    "local-deal-explanation",
    `Compared with ${count === 1 ? "1 saved car" : `${count} saved cars`}: ${listing.make} ${listing.model}, ${listing.year - SIMILAR_YEARS}–${listing.year + SIMILAR_YEARS}, within ${NEARBY_MILES} mi.`,
  );
  const comparables = document.createElement("ul");
  comparables.append(
    ...local.comparables.map(({ listing: other, miles }) =>
      textElement(
        "li",
        "",
        `${other.title} · ${formatPrice(other.price)} · ${formatMileage(other.mileage)} · ${miles < 1 ? "under 1 mi" : `${Math.round(miles)} mi`} away`,
      ),
    ),
  );
  const details = document.createElement("details");
  details.className = "local-deal";
  details.append(summary, explanation, comparables);
  if (count > 1)
    details.append(
      textElement(
        "p",
        "local-deal-average",
        `Average: ${formatPrice(local.average)} · ${formatMileage(Math.round(local.averageMileage))}`,
      ),
    );
  // A cheaper car with far more miles may not be the better deal, so put them side by side.
  details.append(
    textElement(
      "p",
      "local-deal-average",
      `This car: ${formatPrice(listing.price)} · ${formatMileage(listing.mileage)}`,
    ),
  );
  return details;
}

/** "11%", or "under 1%" for a gap too small to round to a whole percent. */
function percentText(percent: number): string {
  const whole = Math.round(Math.abs(percent));
  return whole < 1 ? "under 1%" : `${whole}%`;
}

/** Brings a car's card into view and flashes it, after its pin on the map is clicked. */
function highlightCard(id: string): void {
  const card = listingList.querySelector<HTMLElement>(
    `[data-card-id="${CSS.escape(id)}"]`,
  );
  if (card === null) return;
  card.scrollIntoView({ behavior: "smooth", block: "nearest" });
  card.classList.remove("tile-flash");
  // Reading the size restarts the animation when the same pin is clicked twice.
  void card.offsetWidth;
  card.classList.add("tile-flash");
}

/** Remembers a place the user picked, so the next car added starts there. */
function rememberLocation(location: CarLocation | undefined): void {
  if (location === undefined) return;
  lastLocation = location;
  saveLastLocation(location);
}

/**
 * Under the price: how far it has moved since the car was saved, the target, and a
 * tag when the price is under it. Null when there is nothing to say.
 */
function priceNotes(listing: Listing): HTMLParagraphElement | null {
  const change = priceChange(listing);
  if (change === null && listing.targetPrice === undefined) return null;
  const dealer = dealerPrice(listing);
  const notes = document.createElement("p");
  notes.className = "tile-pricing";
  if (change) {
    const since = change.since
      ? `since ${formatShortDate(change.since)}`
      : "since saved";
    notes.append(
      textElement(
        "span",
        change.amount < 0 ? "price-change price-down" : "price-change price-up",
        `${change.amount < 0 ? "↓" : "↑"} ${formatPrice(Math.abs(change.amount))} ${since}`,
      ),
    );
  }
  if (dealer) {
    notes.append(dealerPriceTag(dealer));
    return notes;
  }
  if (isBelowTarget(listing))
    notes.append(textElement("span", "target-tag", "Below your target"));
  else if (listing.targetPrice !== undefined)
    notes.append(
      textElement(
        "span",
        "target-note",
        `Target ${formatPrice(listing.targetPrice)}`,
      ),
    );
  return notes;
}

/**
 * The price alert after checking the dealer listing: "Price drop $52,202 → $49,900", the
 * dealer's price now, or "Price unavailable", each with when it was checked.
 */
function dealerPriceTag(dealer: DealerPrice): HTMLElement {
  const tag = document.createElement("span");
  tag.className = `dealer-price dealer-price-${dealer.kind}`;
  tag.title = "Checks the dealer listing when you open CarPick";
  const main =
    dealer.kind === "drop"
      ? `Price drop: ${formatPrice(dealer.was)} → ${formatPrice(dealer.now)}`
      : dealer.kind === "same"
        ? `Dealer price ${formatPrice(dealer.now)}, not down to your alert yet`
        : "Price unavailable";
  tag.append(
    textElement("strong", "", main),
    textElement(
      "span",
      "dealer-price-when",
      `Checked ${formatCheckedAt(dealer.checkedAt)}`,
    ),
  );
  return tag;
}

function openPriceDialog(listing: Listing): void {
  pricedListing = listing;
  setText("#price-dialog-car", listing.title);
  newPriceInput.value = String(listing.price);
  // The alert opens on the button it was saved with, and its exact price.
  const choice = alertChoiceFor(listing.price, listing.targetPrice);
  for (const radio of alertRadios()) radio.checked = radio.value === choice;
  newTargetInput.value = choice === "custom" ? String(listing.targetPrice) : "";
  updateAlertTrigger();
  setText(
    "#alert-checked",
    alertCheckedText(listing, carVin(listing), extrasMissing),
  );
  newLocationInput.value = listing.location?.label ?? "";
  // The type comes with the car (from its listing or Add a car), so it's shown, not changed.
  setText(
    "#edit-car-type",
    listing.bodyType ? BODY_TYPE_NAMES[listing.bodyType].one : "Not known",
  );
  showPriceErrors({});
  priceStatus.textContent = "";
  priceHistoryList.replaceChildren(
    ...[...listing.priceHistory].reverse().map((point, i) => {
      const item = document.createElement("li");
      item.append(
        textElement("strong", "", formatPrice(point.price)),
        textElement(
          "span",
          "",
          [
            point.date ? formatShortDate(point.date) : "When saved",
            i === 0 ? "now" : "",
          ]
            .filter(Boolean)
            .join(" · "),
        ),
      );
      return item;
    }),
  );
  priceDialog.showModal();
  newPriceInput.select();
}

/** The Off / $500 drop / $1,000 drop / Custom price buttons in Edit car. */
function alertRadios(): HTMLInputElement[] {
  return [
    ...priceForm.querySelectorAll<HTMLInputElement>(
      'input[name="alertChoice"]',
    ),
  ];
}

/** The alert as picked right now: its exact price, or what's wrong. */
function pickedAlert(): { target: number | undefined } | { error: string } {
  const choice = (alertRadios().find((radio) => radio.checked)?.value ??
    "off") as AlertChoice;
  const price = parsePrice(newPriceInput.value);
  const custom = parseTargetPrice(newTargetInput.value);
  return alertTarget(
    choice,
    price.error === undefined ? price.value : null,
    custom.error === undefined && custom.value !== undefined
      ? custom.value
      : null,
  );
}

/** Shows the custom price box only for Custom, and the exact price the alert goes off at. */
function updateAlertTrigger(): void {
  const choice = alertRadios().find((radio) => radio.checked)?.value;
  newTargetInput.hidden = choice !== "custom";
  const alert = pickedAlert();
  setText(
    "#alert-trigger",
    choice === "off" || choice === undefined
      ? "No alert for this car."
      : "error" in alert
        ? ""
        : alertTriggerText(alert.target!, dealerData),
  );
}

for (const radio of alertRadios())
  radio.addEventListener("change", () => {
    setText("#newTargetPrice-error", "");
    updateAlertTrigger();
    if (radio.value === "custom") newTargetInput.focus();
  });
newTargetInput.addEventListener("input", updateAlertTrigger);
newPriceInput.addEventListener("input", updateAlertTrigger);

function showPriceErrors(errors: {
  price?: string;
  target?: string;
  location?: string;
}): void {
  for (const [input, message] of [
    [newPriceInput, errors.price],
    [newTargetInput, errors.target],
    [newLocationInput, errors.location],
  ] as const) {
    setText(`#${input.id}-error`, message ?? "");
    if (message) input.setAttribute("aria-invalid", "");
    else input.removeAttribute("aria-invalid");
  }
}

async function savePrice(): Promise<void> {
  if (savePriceButton.disabled || pricedListing === null) return;
  const price = parsePrice(newPriceInput.value);
  const alert = pickedAlert();
  if (price.error !== undefined || "error" in alert) {
    showPriceErrors({
      price: price.error,
      target: "error" in alert ? alert.error : undefined,
    });
    return;
  }
  const target = { value: alert.target };
  const place = newLocationInput.value.trim();
  // A place saved before ZIP codes were required can stay as it is.
  if (place !== pricedListing.location?.label) {
    const zipError = zipCodeError(place);
    if (zipError) {
      showPriceErrors({ location: zipError });
      return;
    }
  }
  showPriceErrors({});

  if (place !== "" && place !== pricedListing.location?.label) {
    priceStatus.textContent = `Finding ${place} on the map…`;
    priceStatus.className = "status";
  }
  savePriceButton.disabled = true;
  const resolved = await resolveLocation(place, pricedListing.location);
  savePriceButton.disabled = false;
  if ("error" in resolved) {
    priceStatus.textContent = "";
    showPriceErrors({ location: resolved.error });
    return;
  }

  // Look the car up again in case another tab changed or removed it meanwhile.
  const current = listings.find((listing) => listing.id === pricedListing?.id);
  if (current === undefined) {
    priceDialog.close();
    return;
  }
  const updated = withLocation(
    withPriceUpdate(current, price.value, target.value, todayString()),
    resolved.location,
  );
  rememberLocation(resolved.location);
  listings = listings.map((listing) =>
    listing.id === updated.id ? updated : listing,
  );
  comparedListings = comparedListings.map((listing) =>
    listing.id === updated.id ? updated : listing,
  );
  if (!comparisonSection.hidden) renderComparison();
  renderListings();
  // A new price, ZIP or type changes what the car is scored against.
  void addMarketScores();
  // A new alert (or price) is checked against the dealer listing right away.
  if (updated.targetPrice !== undefined) void checkDealerPrices();
  if (saveListings(listings)) priceDialog.close();
  else {
    priceStatus.textContent =
      "Updated, but this browser couldn't save it. It will be lost on refresh.";
    priceStatus.className = "status status-error";
  }
}

const FACTOR_LABELS: Record<keyof Weights, string> = {
  price: "Price",
  mileage: "Mileage",
  year: "Year",
};

/** One bar per factor showing the points this car earned out of that factor's share. */
function scoreBreakdown(deal: Deal): HTMLDListElement {
  const list = document.createElement("dl");
  list.className = "breakdown";
  list.setAttribute("aria-label", `How the ${deal.score} points add up`);
  for (const { factor, points, max } of deal.breakdown) {
    const bar = document.createElement("span");
    bar.className = "breakdown-bar";
    bar.setAttribute("aria-hidden", "true");
    const fill = document.createElement("span");
    fill.style.width = `${(100 * points) / max}%`;
    bar.append(fill);

    const name = document.createElement("dt");
    name.textContent = FACTOR_LABELS[factor];
    const value = document.createElement("dd");
    value.append(
      bar,
      textElement("span", "breakdown-points", `${points}/${max}`),
    );
    const row = document.createElement("div");
    row.className = "breakdown-row";
    row.append(name, value);
    list.append(row);
  }
  return list;
}

/**
 * A four-step meter and label for the car's deal rating, or a note when it has none yet.
 * It says what the rating is measured against, since it isn't a market price check.
 */
function dealRow(deal: Deal | undefined): HTMLElement {
  const row = document.createElement("p");
  if (deal === undefined) {
    row.className = "deal-row deal-none";
    row.textContent = "Add another car to rate this deal";
    return row;
  }
  row.className = `deal-row deal-${deal.rating}`;
  const meter = document.createElement("span");
  meter.className = "deal-meter";
  meter.setAttribute("aria-hidden", "true");
  meter.append(...[1, 2, 3, 4].map(() => document.createElement("span")));
  row.append(
    meter,
    textElement("strong", "deal-label", deal.label),
    textElement("span", "deal-score", `${deal.score}/100`),
    textElement(
      "span",
      "deal-basis",
      `Compared with your ${listings.length} saved cars, not market prices`,
    ),
  );
  return row;
}

/** Shows CarPick's own picture of the chosen model in the form, if it has one. */
function updateModelPreview(): void {
  const { year, make, model } = carPicker.read();
  const photo = modelPhotoUrl(make, model);
  modelPreview.hidden = photo === undefined;
  if (photo === undefined) return;
  if (modelPreviewImage.getAttribute("src") !== photo)
    modelPreviewImage.src = photo;
  modelPreviewImage.alt = [year, make, model].filter(Boolean).join(" ");
}

/** The page address for Add a car, so the browser's back button returns to the shortlist. */
const ADD_PAGE_HASH = "#add";
/** The car just saved, flashed once the shortlist is showing again. */
let justSavedId: string | null = null;
/** True while Add a car holds a quiz pick, which is cleared if the user leaves without saving. */
let filledFromQuiz = false;
/** The dealer listing Add a car was filled from, so saving keeps its photo, dealer and link. */
let pendingFound: FoundCar | null = null;

function openAddForm(): void {
  // Opened some other way than Find similar cars, so there's no car to compare with.
  similarFrom = null;
  location.hash = ADD_PAGE_HASH;
}

/** The saved car Find similar cars started from, to offer comparing it with the next one saved. */
let similarFrom: string | null = null;

/** Shows Add a car or the shortlist, whichever the address asks for. */
function showPage(): void {
  // The login page shows on its own (a signed-in account goes to its shortlist instead).
  if (location.hash === LOGIN_HASH && signedInHere !== null) {
    location.replace("#");
    return;
  }
  // Every page shows the shortlist count in the top bar, but only the shortlist page draws
  // the cars, so set the count here (it would otherwise stay 0 on Log in or Add a car).
  navCount.textContent = String(listings.length);
  const loggingIn = location.hash === LOGIN_HASH;
  loginPage.hidden = !loggingIn;
  if (loggingIn) {
    addPage.hidden = true;
    hero.hidden = true;
    dashboard.hidden = true;
    document.body.classList.add("adding-car");
    renderLoginPage();
    loginEmail.focus();
    return;
  }
  // Find cars was folded into Add a car, so an old #find link opens Add a car.
  if (location.hash === "#find") {
    location.replace(ADD_PAGE_HASH);
    return;
  }
  const adding = location.hash === ADD_PAGE_HASH;
  addPage.hidden = !adding;
  hero.hidden = adding;
  dashboard.hidden = adding;
  // The compare tray floats over the page, and only belongs with the shortlist.
  document.body.classList.toggle("adding-car", adding);
  if (adding) {
    // Nothing is filled in ahead of time: the user types the car's own ZIP, price and miles.
    addSearch.redraw();
    updateModelPreview();
    window.scrollTo(0, 0);
    // Searching dealer listings comes first, so start there (focus would scroll past it).
    const blank = pendingFound === null && !filledFromQuiz;
    if (dealerSearch && blank) addSearchCar.focus();
    else {
      showManualForm(true);
      // Without dealer listings, stay at the top so the "coming soon" note is seen first.
      carPicker
        .activeControl("year")
        .focus({ preventScroll: !dealerSearch && blank });
    }
    return;
  }
  formStatus.textContent = "";
  showErrors({});
  if (filledFromQuiz || pendingFound !== null) clearAddForm();
  // The map can't measure itself while hidden, so redraw now that it's visible.
  renderListings();
  if (justSavedId !== null) {
    // Jump straight to the new car rather than scrolling down from the top.
    const card = listingList.querySelector(
      `[data-card-id="${CSS.escape(justSavedId)}"]`,
    );
    card?.scrollIntoView({ block: "center" });
    highlightCard(justSavedId);
    const saved = listings.find((listing) => listing.id === justSavedId);
    // Saved from Find similar cars: offer to compare it with the car it started from.
    if (comparePairAfterSave && saved)
      offerCompare(comparePairAfterSave, saved);
    // Saved, but a filter hides it: say so, rather than seem like it didn't save.
    else if (!card && saved) explainHiddenCar(saved);
    comparePairAfterSave = null;
    justSavedId = null;
  } else if (location.hash.length > 1)
    // Links like "How scoring works" point into the shortlist page.
    document.getElementById(location.hash.slice(1))?.scrollIntoView();
  else window.scrollTo(0, 0);
}

/** The car Find similar cars started from and the one just saved from it, to compare. */
let comparePairAfterSave: [string, string] | null = null;

/** "Saved the … Compare it with your …" with Compare now, which opens the comparison. */
function offerCompare(pair: [string, string], saved: Listing): void {
  const from = listings.find((listing) => listing.id === pair[0]);
  if (!from) return;
  showToast(
    `Saved the ${saved.title}. Compare it with your ${from.title}?`,
    { label: "Compare now", run: () => compareCars(pair) },
    // Longer than other messages, to have time to press it.
    20_000,
  );
}

/** Selects exactly these cars and opens the comparison. */
function compareCars(ids: readonly string[]): void {
  hideToast();
  selectedIds.clear();
  for (const id of ids)
    if (listings.some((listing) => listing.id === id)) selectedIds.add(id);
  renderListings();
  comparedListings = listings.filter((listing) => selectedIds.has(listing.id));
  renderComparison();
  comparisonSection.scrollIntoView({ behavior: "smooth", block: "start" });
}

/**
 * After saving a car that the filters hide, says why. When it's a must-have it isn't
 * confirmed to have yet, offers to open its checklist to mark it or paste its listing.
 */
function explainHiddenCar(listing: Listing): void {
  const unconfirmed = mustHaves.filter(
    (feature) => listing.features?.[feature.id] !== "yes",
  );
  if (unconfirmed.length === 0) {
    showToast(`Saved the ${listing.title}. Your filters hide it right now.`, {
      label: "Show all cars",
      run: () => {
        hideToast();
        clearAllFilters();
      },
    });
    return;
  }
  const names = unconfirmed.map((feature) => feature.label).join(", ");
  showToast(
    `Saved the ${listing.title}. It's hidden until it's confirmed to have ${names}.`,
    {
      label: "Open checklist",
      run: () => {
        hideToast();
        openDetails(listing, "checklist");
      },
    },
  );
}

function removeCar(listing: Listing): void {
  const index = listings.findIndex((saved) => saved.id === listing.id);
  if (index === -1) return;
  lastRemoved = { listing, index, wasSelected: selectedIds.has(listing.id) };
  listings = withoutListing(listings, listing.id);
  const saved = saveListings(listings);
  syncWithListings();
  showToast(
    saved
      ? `Removed ${listing.title}.`
      : `Removed ${listing.title}, but this browser couldn't save the change.`,
    { label: "Undo", run: undoRemove },
  );
}

function undoRemove(): void {
  if (lastRemoved === null) return;
  const { listing, index, wasSelected } = lastRemoved;
  lastRemoved = null;
  listings = restoreListing(listings, listing, index);
  if (wasSelected && selectedIds.size < MAX_TO_COMPARE)
    selectedIds.add(listing.id);
  saveListings(listings);
  hideToast();
  renderListings();
  listingList
    .querySelector<HTMLInputElement>(
      `[data-listing-id="${CSS.escape(listing.id)}"]`,
    )
    ?.focus();
}

/** The toast's button: Undo after removing a car, Open checklist after saving a hidden one. */
let toastAction: (() => void) | null = null;

function showToast(
  message: string,
  action?: { label: string; run: () => void },
  showFor = TOAST_MS,
): void {
  toastMessage.textContent = message;
  toast.hidden = false;
  toastAction = action?.run ?? null;
  toastUndo.hidden = action === undefined;
  if (action) {
    toastUndo.textContent = action.label;
    toastUndo.focus({ preventScroll: true });
  }
  clearTimeout(toastTimer);
  toastTimer = setTimeout(hideToast, showFor);
}

function hideToast(): void {
  clearTimeout(toastTimer);
  toast.hidden = true;
}

/**
 * After the saved cars change, drops anything that no longer exists from the
 * selection and the comparison table, then redraws.
 */
function syncWithListings(): void {
  const savedIds = new Set(listings.map((listing) => listing.id));
  for (const id of selectedIds) if (!savedIds.has(id)) selectedIds.delete(id);
  comparedListings = comparedListings.filter((listing) =>
    savedIds.has(listing.id),
  );
  if (comparedListings.length < MIN_TO_COMPARE) {
    comparedListings = [];
    comparisonSection.hidden = true;
  }
  renderListings();
}

function textElement(
  tag: "span" | "strong" | "h3" | "p" | "li" | "summary" | "dt" | "dd",
  className: string,
  text: string,
): HTMLElement {
  const element = document.createElement(tag);
  element.className = className;
  element.textContent = text;
  return element;
}

/** Updates the checkboxes and Compare button in place, so keyboard focus stays put. */
function renderSelection(): void {
  const selectionFull = selectedIds.size >= MAX_TO_COMPARE;
  for (const checkbox of listingList.querySelectorAll<HTMLInputElement>(
    "input[type=checkbox]",
  )) {
    checkbox.disabled = selectionFull && !checkbox.checked;
    checkbox.parentElement!.querySelector(".tile-compare-text")!.textContent =
      compareToggleText(checkbox);
  }

  const count = selectedIds.size;
  compareTray.hidden = count === 0;
  // The Compare button only appears once there are two cars to compare.
  compareButton.hidden = count < MIN_TO_COMPARE;
  compareButton.disabled = count < MIN_TO_COMPARE;
  compareButton.textContent = `Compare ${count} cars`;
  // With the price, so two cars with the same name can be told apart.
  const picked = listings
    .filter((listing) => selectedIds.has(listing.id))
    .map((listing) => `${listing.title} (${formatPrice(listing.price)})`)
    .join(" and ");
  let nextStep = "";
  if (listings.length < MIN_TO_COMPARE)
    nextStep = "Save another car to compare";
  else if (count < MIN_TO_COMPARE) nextStep = "Pick one more car to compare";
  else if (count === MAX_TO_COMPARE) nextStep = "That's the most at once";
  else nextStep = "Pick one more, or press Compare";
  compareHint.replaceChildren();
  if (count > 0)
    compareHint.append(
      textElement("strong", "", picked),
      textElement("span", "compare-tray-next", ` · ${nextStep}`),
    );
  makeRoomForTray();
}

/** The card's compare button says whether this car is already in the comparison. */
function compareToggleText(checkbox: HTMLInputElement): string {
  return checkbox.checked ? "Added to compare" : "Add to compare";
}

const SCORE_EXPLANATION =
  "Scores are the same as on each car's card: every saved car is scored against all your saved cars on price, mileage and year. Best first; green marks the best in each row, and the others show how far behind they are.";

/** Draws the comparison table for comparedListings, ranked by their deal scores. */
function renderComparison(): void {
  const scored = scoreOnCards(comparedListings);
  scoreHint.textContent = scored
    ? SCORE_EXPLANATION
    : "These cars can't be scored.";
  scoreHint.className = scored ? "hint" : "hint status-error";
  const ordered = scored
    ? scored.map((entry) => entry.listing)
    : comparedListings;
  renderWinner(scored);

  const headerRow = document.createElement("tr");
  headerRow.append(document.createElement("td"));
  ordered.forEach((listing, i) => {
    const heading = document.createElement("th");
    heading.scope = "col";
    if (scored) {
      const rank = document.createElement("span");
      rank.className = "rank";
      rank.textContent = `#${scored[i].rank}`;
      heading.append(rank);
    }
    heading.append(listing.title);
    headerRow.append(heading);
  });
  const head = document.createElement("thead");
  head.append(headerRow);

  const scoreRow = tableRow(
    "Score",
    scored
      ? scored.map((entry) => ({
          text: `${entry.score} / 100`,
          isBest: entry.rank === 1,
        }))
      : ordered.map(() => ({ text: "—", isBest: false })),
  );
  if (scored)
    // Name the deal rating too, so it reads the same as the car's card.
    scored.forEach((entry, i) =>
      scoreRow.cells[i + 1].append(
        textElement("span", "cell-note", entry.dealLabel),
      ),
    );
  scoreRow.className = "score-row";
  const body = document.createElement("tbody");
  body.append(
    scoreRow,
    ...compareListings(ordered).map((row) => tableRow(row.label, row.cells)),
    ...safetyRows(ordered.map(safetyLookupFor)).map((row) =>
      tableRow(row.label, row.cells),
    ),
    // The user's own test drive verdicts, side by side.
    tableRow(
      "Your decision",
      ordered.map((listing) => ({
        text: listing.testDrive?.decision
          ? DECISION_NAMES[listing.testDrive.decision]
          : "Not decided",
        isBest: false,
      })),
    ),
    tableRow(
      "Concerns",
      ordered.map((listing) => ({
        text: listing.testDrive?.concerns || "None noted",
        isBest: false,
      })),
    ),
    ...mustHaveRows(ordered),
    ...quoteRows(ordered),
    ...inspectionRows(ordered),
  );
  const warning = cheaperOnlineWarning(
    ordered.map((listing) => ({ listing, quote: listing.quote })),
  );
  quoteWarning.hidden = warning === null;
  quoteWarning.textContent = warning ?? "";
  const repairsNote = cheaperBeforeRepairsNote(ordered);
  repairsWarning.hidden = repairsNote === null;
  repairsWarning.textContent = repairsNote ?? "";

  comparisonTable.replaceChildren(head, body, ...comparisonSpecs(ordered));
  renderUpgrade();
  comparisonSection.hidden = false;
}

/**
 * The Specs part of the comparison: a row that opens and closes it, and, when open, a row per
 * spec. Specs are only fetched once it's opened.
 */
function comparisonSpecs(ordered: Listing[]): HTMLTableSectionElement[] {
  const toggle = document.createElement("button");
  toggle.type = "button";
  toggle.className = "specs-toggle";
  toggle.setAttribute("aria-expanded", String(comparisonSpecsOpen));
  toggle.textContent = `${comparisonSpecsOpen ? "▾" : "▸"} Specs: engine, transmission, MPG, fuel cost`;
  toggle.addEventListener("click", () => {
    comparisonSpecsOpen = !comparisonSpecsOpen;
    renderComparison();
  });
  const toggleCell = document.createElement("th");
  toggleCell.scope = "colgroup";
  toggleCell.colSpan = ordered.length + 1;
  toggleCell.append(toggle);
  const toggleRow = document.createElement("tr");
  toggleRow.className = "specs-toggle-row";
  toggleRow.append(toggleCell);
  const toggleBody = document.createElement("tbody");
  toggleBody.append(toggleRow);
  if (!comparisonSpecsOpen) return [toggleBody];

  const specsBody = document.createElement("tbody");
  specsBody.className = "specs-rows";
  specsBody.append(
    ...specRows(
      ordered.map((listing) => specsLookupFor(listing, listing.specsId)),
    ).map((row) => tableRow(row.label, row.cells)),
  );
  return [toggleBody, specsBody];
}

/** fueleconomy.gov's specs for a car, fetched once per visit and shared by every screen that asks. */
function specsRequest(
  car: { year: number; make: string; model: string },
  versionId: number | undefined,
): Promise<CarSpecs[]> {
  const key = specsKey(car, versionId);
  let request = specsRequests.get(key);
  if (request === undefined) {
    request = fetchCarSpecs(car, versionId);
    specsRequests.set(key, request);
    // An outage isn't kept, so asking again later (like reopening Model years) can work.
    request.catch(() => specsRequests.delete(key));
  }
  return request;
}

/**
 * fueleconomy.gov's specs for a car: the picked version, or all of them when none was picked.
 * Starts the lookup the first time, and redraws whatever shows specs when it finishes.
 */
function specsLookupFor(
  car: { year: number; make: string; model: string },
  versionId: number | undefined,
): SpecsLookup {
  const key = specsKey(car, versionId);
  const known = specsLookups.get(key);
  if (known) return known;
  const loading: SpecsLookup = { status: "loading" };
  specsLookups.set(key, loading);
  specsRequest(car, versionId)
    .then((specs): SpecsLookup => ({ status: "done", specs }))
    .catch((): SpecsLookup => ({ status: "error" }))
    .then((lookup) => {
      specsLookups.set(key, lookup);
      if (!comparisonSection.hidden) renderComparison();
      const shown = detailsListing();
      if (shown && detailsDialog.open) fillSpecs(specsPanel, shown);
    });
  return loading;
}

/** Fills a card's Specs dropdown with one line per spec, and where they come from. */
function fillSpecs(panel: HTMLElement, listing: Listing): void {
  const lookup = specsLookupFor(listing, listing.specsId);
  panel.querySelector(":scope > .specs-view")?.remove();
  const view = document.createElement("div");
  view.className = "specs-view";
  panel.append(view);
  // Loading, unreachable and not found get one plain line, not the same words on every row.
  const summary = lookup.status === "done" ? specsSummary(lookup.specs) : null;
  if (summary === null) {
    view.append(
      textElement(
        "p",
        "specs-source",
        lookup.status === "loading"
          ? "Loading specs…"
          : lookup.status === "error"
            ? "Couldn't reach fueleconomy.gov. Try again later."
            : "fueleconomy.gov has no specs for this model.",
      ),
    );
    return;
  }

  const headline = document.createElement("dl");
  headline.className = "specs-headline";
  for (const [value, label] of [
    [summary.combinedMpg, `${summary.mpgUnit} combined`],
    [summary.fuelCost, "fuel per year"],
    [summary.drive, "drive"],
  ]) {
    const stat = document.createElement("div");
    stat.append(
      textElement("dd", "specs-big", value),
      textElement("dt", "", label),
    );
    headline.append(stat);
  }

  const bars = document.createElement("div");
  bars.className = "specs-bars";
  for (const [label, span] of [
    ["City", summary.city],
    ["Highway", summary.highway],
  ] as const) {
    const text =
      span.low === span.high ? `${span.low}` : `${span.low}–${span.high}`;
    const track = document.createElement("span");
    track.className = "specs-bar";
    const fill = document.createElement("span");
    fill.style.width = `${Math.min(100, (span.high / summary.mpgScale) * 100)}%`;
    track.append(fill);
    const row = document.createElement("p");
    row.className = "specs-bar-row";
    row.setAttribute("aria-label", `${label}: ${text} ${summary.mpgUnit}`);
    row.append(
      textElement("span", "specs-bar-label", label),
      track,
      textElement("span", "specs-bar-value", text),
    );
    bars.append(row);
  }

  const details = document.createElement("dl");
  details.className = "specs-lines";
  details.append(
    textElement("dt", "", "Engine"),
    textElement("dd", "", summary.engineLine),
    textElement("dt", "", "Fuel"),
    textElement("dd", "", summary.fuelLine),
  );

  const source = textElement(
    "p",
    "specs-source",
    "From fueleconomy.gov (US EPA)",
  );
  if (summary.varies)
    source.prepend(
      textElement("span", "specs-varies", "Varies by version"),
      " ",
    );
  view.append(headline, bars, details, source);
}

/** The year, make and model chosen in Add a car, or null until all three are. */
function chosenCar(): { year: number; make: string; model: string } | null {
  const { year, make, model } = carPicker.read();
  const yearNumber = Number(year);
  if (!Number.isInteger(yearNumber) || yearNumber <= 0) return null;
  if (make.trim() === "" || model.trim() === "") return null;
  return { year: yearNumber, make, model };
}

/**
 * Shows the Version list in Add a car once a year, make and model are chosen, reloading it
 * only when the car changes. The specs themselves show on the car's card after it's saved.
 */
async function refreshVersions(): Promise<void> {
  const car = chosenCar();
  specsField.hidden = car === null;
  if (car === null) {
    versionsShownFor = "";
    return;
  }
  const key = specsKey(car);
  if (key === versionsShownFor) return;
  versionsShownFor = key;
  const request = ++versionsRequest;
  specsSelect.replaceChildren(new Option("Loading versions…", ""));
  specsSelect.disabled = true;
  specsNote.textContent = "";
  let versions;
  try {
    versions = await fetchVersions(car);
  } catch {
    if (request !== versionsRequest) return;
    specsSelect.replaceChildren(new Option("Not sure", ""));
    specsNote.textContent =
      "Couldn't reach fueleconomy.gov for versions. You can still save the car.";
    return;
  }
  if (request !== versionsRequest) return;
  specsSelect.replaceChildren(
    new Option("Not sure (show the range)", ""),
    ...versions.map((version) => new Option(version.label, String(version.id))),
  );
  specsSelect.disabled = versions.length === 0;
  specsNote.textContent =
    versions.length === 0
      ? "fueleconomy.gov has no specs for this model."
      : "Pick the engine and transmission if you know them. The car's specs show on its card after you save.";
}

/**
 * What NHTSA says about this car's year, make and model. Starts the lookup the first time
 * and redraws the comparison when it finishes.
 */
function safetyLookupFor(listing: Listing): SafetyLookup {
  const key = safetyKey(listing);
  const known = safetyLookups.get(key);
  if (known) return known;
  const loading: SafetyLookup = { status: "loading" };
  safetyLookups.set(key, loading);
  fetchSafetyFacts(listing)
    .then((facts): SafetyLookup => ({ status: "done", facts }))
    .catch((): SafetyLookup => ({ status: "error" }))
    .then((lookup) => {
      safetyLookups.set(key, lookup);
      if (!comparisonSection.hidden) renderComparison();
    });
  return loading;
}

interface ComparedScore {
  listing: Listing;
  score: number;
  dealLabel: string;
  /** 1 is best; cars with the same score share a rank. */
  rank: number;
}

/**
 * Ranks the compared cars by the score on their cards, so the comparison never disagrees
 * with the shortlist. Null if there's nothing to score on (never with the fixed weights).
 */
function scoreOnCards(compared: Listing[]): ComparedScore[] | null {
  const deals = dealRatings(listings, weights);
  if (deals === null) return null;
  const scored = compared
    .map((listing) => {
      const deal = deals.get(listing.id)!;
      return { listing, score: deal.score, dealLabel: deal.label };
    })
    .sort((a, b) => b.score - a.score);
  return scored.map((entry) => ({
    ...entry,
    rank: 1 + scored.filter((other) => other.score > entry.score).length,
  }));
}

/** Names the top-ranked car (or cars, if tied) above the table, and says why it won. */
function renderWinner(scored: ComparedScore[] | null): void {
  winner.hidden = scored === null;
  if (scored === null) return;
  const best = scored.filter((entry) => entry.rank === 1);
  winnerLabel.textContent =
    best.length === 1 ? "Best deal for you" : "Tied for best deal";
  winnerName.textContent = best.map((entry) => entry.listing.title).join(" & ");
  winnerScore.textContent = `${best[0].score}/100`;
  winnerWhy.textContent =
    best.length === 1
      ? explainWin(best[0].listing, scored[1].listing, weights)
      : "They score the same on price, mileage and year.";
}

function tableRow(label: string, cells: ComparisonCell[]): HTMLTableRowElement {
  const row = document.createElement("tr");
  const heading = document.createElement("th");
  heading.scope = "row";
  heading.textContent = label;
  row.append(heading);
  for (const cell of cells) {
    const td = document.createElement("td");
    td.textContent = cell.text;
    if (cell.behind) td.append(textElement("span", "cell-note", cell.behind));
    if (cell.note) td.append(textElement("span", "cell-note", cell.note));
    if (cell.list) td.append(expandableList(cell.list));
    if (cell.isBest) {
      td.className = "best";
      // Screen readers can't see the green, so say it in words.
      const bestNote = document.createElement("span");
      bestNote.className = "visually-hidden";
      bestNote.textContent = " (best)";
      td.append(bestNote);
    }
    row.append(td);
  }
  return row;
}

/** A "What for?" toggle that opens a short list, used for each car's recalls. */
function expandableList(items: string[]): HTMLDetailsElement {
  const details = document.createElement("details");
  details.className = "cell-list";
  details.append(textElement("summary", "", "What for?"));
  const list = document.createElement("ul");
  list.append(...items.map((item) => textElement("li", "", item)));
  details.append(list);
  return details;
}

/** Oldest year in Your priorities' year lists. */
const OLDEST_FILTER_YEAR = 1990;
const yearFrom = document.querySelector<HTMLSelectElement>("#year-from")!;
const yearTo = document.querySelector<HTMLSelectElement>("#year-to")!;

/** Sets Your priorities' switches, sliders and year lists to match priorityFilters. */
function showPriorityControls(): void {
  for (const name of SCORED_PRIORITIES) {
    const { on, min } = priorityFilters[name];
    const toggle = document.querySelector<HTMLInputElement>(
      `#priority-${name}-on`,
    )!;
    const slider = document.querySelector<HTMLInputElement>(`#weight-${name}`)!;
    toggle.checked = on;
    slider.value = String(min);
    slider.disabled = !on;
    document.querySelector<HTMLOutputElement>(
      `#weight-${name}-value`,
    )!.textContent = on ? `${min}+` : "Off";
  }
  yearFrom.value = String(priorityFilters.year.from ?? "");
  yearTo.value = String(priorityFilters.year.to ?? "");
  yearFrom.classList.toggle("is-active", yearFrom.value !== "");
  yearTo.classList.toggle("is-active", yearTo.value !== "");
}

/**
 * Your priorities: an on/off switch and an "at least" slider for the price and mileage
 * scores, and From and To lists for the years to show.
 */
function setUpPriorityControls(): void {
  const changed = () => {
    savePriorityFilters(priorityFilters);
    showPriorityControls();
    renderListings();
  };
  for (const name of SCORED_PRIORITIES) {
    const toggle = document.querySelector<HTMLInputElement>(
      `#priority-${name}-on`,
    )!;
    const slider = document.querySelector<HTMLInputElement>(`#weight-${name}`)!;
    toggle.addEventListener("change", () => {
      priorityFilters[name].on = toggle.checked;
      changed();
    });
    slider.addEventListener("input", () => {
      priorityFilters[name].min = Number(slider.value);
      changed();
    });
  }
  const years: string[] = [];
  for (let year = newestModelYear(); year >= OLDEST_FILTER_YEAR; year--)
    years.push(String(year));
  for (const [select, end] of [
    [yearFrom, "from"],
    [yearTo, "to"],
  ] as const) {
    select.append(
      new Option("Any", ""),
      ...years.map((year) => new Option(year, year)),
    );
    select.addEventListener("change", () => {
      priorityFilters.year = pickYear(
        priorityFilters.year,
        end,
        select.value === "" ? null : Number(select.value),
      );
      changed();
    });
  }
  showPriorityControls();
}

/** Turns every priority off and allows any year, so they no longer hide cars. */
function turnOffPriorities(): void {
  for (const name of SCORED_PRIORITIES) priorityFilters[name].on = false;
  priorityFilters.year = { from: null, to: null };
  savePriorityFilters(priorityFilters);
  showPriorityControls();
}

function showErrors(errors: ListingErrors): void {
  for (const marked of form.querySelectorAll("[aria-invalid]"))
    marked.removeAttribute("aria-invalid");
  for (const name of FIELD_NAMES) {
    const message = errors[name] ?? "";
    document.querySelector<HTMLParagraphElement>(
      `#${name}-error`,
    )!.textContent = message;
    if (message !== "") fieldControl(name).setAttribute("aria-invalid", "");
  }
}

const FIX_FIELDS = "Please fix the highlighted fields.";

/**
 * Editing a field clears its error, so "Choose a year." doesn't stay under a year that's now
 * chosen. Save checks everything again.
 */
function clearFieldError(event: Event): void {
  const control = event.target as HTMLElement;
  const name = control.id.replace(/-other$/, "") as keyof ListingFormInput;
  if (!FIELD_NAMES.includes(name)) return;
  setText(`#${name}-error`, "");
  control.removeAttribute("aria-invalid");
  fieldControl(name).removeAttribute("aria-invalid");
  if (
    formStatus.textContent === FIX_FIELDS &&
    form.querySelector("[aria-invalid]") === null
  )
    formStatus.textContent = "";
}
form.addEventListener("input", clearFieldError);
form.addEventListener("change", clearFieldError);

function fieldControl(name: keyof ListingFormInput): HTMLElement {
  return name === "year" || name === "make" || name === "model"
    ? carPicker.activeControl(name)
    : document.querySelector<HTMLInputElement>(`#${name}`)!;
}

function readForm(): ListingFormInput {
  const data = new FormData(form);
  return {
    ...carPicker.read(),
    price: String(data.get("price") ?? ""),
    mileage: String(data.get("mileage") ?? ""),
    alertDrop: String(data.get("alertDrop") ?? ""),
    alertPrice: String(data.get("alertPrice") ?? ""),
    location: String(data.get("location") ?? ""),
    bodyType: String(data.get("bodyType") ?? ""),
    specsId: String(data.get("specsId") ?? ""),
  };
}

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  if (saveCarButton.disabled) return;
  const input = readForm();
  const result = Listing.fromForm(input);
  if (!result.ok) {
    showFormProblem(result.errors);
    return;
  }

  const place = input.location?.trim() ?? "";
  if (place !== "") {
    formStatus.textContent = `Finding ${place} on the map…`;
    formStatus.className = "status";
  }
  saveCarButton.disabled = true;
  const resolved = await resolveLocation(place, lastLocation);
  saveCarButton.disabled = false;
  if ("error" in resolved) {
    showFormProblem({ location: resolved.error });
    return;
  }
  const listing = withFound(
    withLocation(result.listing, resolved.location),
    pendingFound,
  );
  rememberLocation(resolved.location);

  showErrors({});
  listings = [...listings, listing];
  const saved = saveListings(listings);
  clearAddForm();
  if (!saved) {
    // Stay here so the warning is seen; the car is still on the shortlist for now.
    renderListings();
    formStatus.textContent = `Added ${listing.title}, but this browser won't keep it after a refresh.`;
    formStatus.className = "status status-error";
    return;
  }
  justSavedId = listing.id;
  comparePairAfterSave =
    similarFrom !== null &&
    similarFrom !== listing.id &&
    listings.some((saved) => saved.id === similarFrom)
      ? [similarFrom, listing.id]
      : null;
  similarFrom = null;
  location.hash = "";
  void addMissingPhotos();
  void addMarketScores();
  void addConfirmedFeatures();
  if (listing.targetPrice !== undefined) void checkDealerPrices();
});

/** Empties Add a car, so the next car starts from nothing. */
function clearAddForm(): void {
  form.reset();
  showCustomAlert();
  bodyTypeChosenByUser = false;
  carPicker.reset();
  void refreshVersions();
  filledFromQuiz = false;
  pendingFound = null;
  renderBrowse();
  // The type was cleared, so the dealer search shows every make and type again.
  addSearchCar.refresh();
  addSearch.redraw();
  document.querySelector<HTMLElement>("#similar-note")!.hidden = true;
  // Without dealer listings, the form is the way to add a car, so it starts open.
  showManualForm(!dealerSearch);
}

function showFormProblem(errors: ListingErrors): void {
  showErrors(errors);
  formStatus.textContent = FIX_FIELDS;
  formStatus.className = "status status-error";
}

compareButton.addEventListener("click", () => {
  comparedListings = listings.filter((listing) => selectedIds.has(listing.id));
  renderComparison();
  comparisonSection.scrollIntoView({ behavior: "smooth", block: "start" });
});

// Without this, a second open tab would overwrite cars added in the first one on its next save.
watchListingsFromOtherTabs(() => {
  listings = loadListings();
  syncWithListings();
});

toastUndo.addEventListener("click", () => toastAction?.());
for (const button of [
  openAddButton,
  document.querySelector<HTMLButtonElement>("#empty-add-button")!,
  document.querySelector<HTMLButtonElement>("#hero-add-button")!,
])
  button.addEventListener("click", openAddForm);
priceForm.addEventListener("submit", (event) => {
  event.preventDefault();
  void savePrice();
});
document
  .querySelector<HTMLButtonElement>("#close-price-button")!
  .addEventListener("click", () => priceDialog.close());
priceDialog.addEventListener("click", (event) => {
  if (event.target === priceDialog) priceDialog.close();
});
priceDialog.addEventListener("close", () => {
  pricedListing = null;
});
window.addEventListener("hashchange", showPage);
for (const checkbox of dealFilter.querySelectorAll<HTMLInputElement>(
  "input[type=checkbox]",
))
  checkbox.addEventListener("change", () => {
    if (checkbox.checked) shownRatings.add(checkbox.value as DealRating);
    else shownRatings.delete(checkbox.value as DealRating);
    renderListings();
  });
document
  .querySelector<HTMLButtonElement>("#clear-filter-button")!
  .addEventListener("click", clearAllFilters);
document
  .querySelector<HTMLButtonElement>("#clear-all-filters")!
  .addEventListener("click", clearAllFilters);
const sidebar = document.querySelector<HTMLElement>("#sidebar")!;
const filtersToggle =
  document.querySelector<HTMLButtonElement>("#filters-toggle")!;
filtersToggle.addEventListener("click", () => {
  const open = !sidebar.classList.contains("is-open");
  sidebar.classList.toggle("is-open", open);
  filtersToggle.setAttribute("aria-expanded", String(open));
});

// List | Map: cards, or the cars pinned on a map.
const viewButtons = {
  list: document.querySelector<HTMLButtonElement>("#view-list")!,
  map: document.querySelector<HTMLButtonElement>("#view-map")!,
};
for (const mode of ["list", "map"] as const)
  viewButtons[mode].addEventListener("click", () => {
    viewMode = mode;
    viewButtons.list.setAttribute("aria-pressed", String(mode === "list"));
    viewButtons.map.setAttribute("aria-pressed", String(mode === "map"));
    renderListings();
  });
sortOrder.addEventListener("change", renderListings);
// The make and model can be picked from a list or typed under "Other…".
form.addEventListener("change", (event) => {
  if (event.target === bodyTypeSelect) {
    bodyTypeChosenByUser = bodyTypeSelect.value !== "";
    carPicker.refreshModels();
  } else suggestBodyType();
  renderBrowse();
  updateModelPreview();
  void refreshVersions();
});
form.addEventListener("input", updateModelPreview);
alertDropSelect.addEventListener("change", () => {
  showCustomAlert();
  if (!alertPriceInput.hidden) alertPriceInput.focus();
});
searchInput.addEventListener("input", renderListings);
distanceSelect.addEventListener("change", () => void updateSearchArea());
homeZipInput.addEventListener("input", () => {
  const zip = homeZipInput.value.trim();
  if (zip === "" || isZipCode(zip)) void updateSearchArea();
});
distanceSelect.value = String(searchArea.miles ?? "");
homeZipInput.value =
  searchArea.home?.label ??
  (lastLocation && isZipCode(lastLocation.label) ? lastLocation.label : "");
clearCompareButton.addEventListener("click", () => {
  selectedIds.clear();
  renderListings();
});

bodyTypeSelect.replaceChildren(
  new Option("Choose type", ""),
  ...BODY_TYPES.map((type) => new Option(BODY_TYPE_NAMES[type].one, type)),
);

setUpFilterBar();
setUpPriorityControls();
renderBrowse();

// ---------- "Help me choose" quiz ----------

const quizDialog = document.querySelector<HTMLDialogElement>("#quiz-dialog")!;
const quizForm = document.querySelector<HTMLFormElement>("#quiz-form")!;
const quizSteps = [
  ...quizForm.querySelectorAll<HTMLFieldSetElement>(".quiz-step"),
];
const quizProgress =
  document.querySelector<HTMLParagraphElement>("#quiz-progress")!;
const quizError = document.querySelector<HTMLParagraphElement>("#quiz-error")!;
const quizBack = document.querySelector<HTMLButtonElement>("#quiz-back")!;
const quizNext = document.querySelector<HTMLButtonElement>("#quiz-next")!;
const quizResult = document.querySelector<HTMLDivElement>("#quiz-result")!;
/** Which question is showing, from 0. */
let quizStep = 0;

function openQuiz(): void {
  restartQuiz();
  quizDialog.showModal();
}

function restartQuiz(): void {
  quizForm.reset();
  quizCustom.hidden = true;
  quizForm.hidden = false;
  quizResult.hidden = true;
  showQuizStep(0);
}

function showQuizStep(step: number): void {
  quizStep = step;
  quizSteps.forEach((fieldset, i) => (fieldset.hidden = i !== step));
  quizProgress.textContent = `Question ${step + 1} of ${quizSteps.length}`;
  quizError.textContent = "";
  quizBack.hidden = step === 0;
  quizNext.disabled = false;
  quizNext.textContent = step === quizSteps.length - 1 ? "See my cars" : "Next";
  quizSteps[step]
    .querySelector<HTMLInputElement>("input:checked, input")
    ?.focus();
}

const quizCustom = document.querySelector<HTMLDivElement>("#quiz-custom")!;

/**
 * The budget picked in the quiz: a range like "10000-20000" (either end may be blank), or the
 * From and To boxes. An error message when the boxes don't make a range.
 */
function readBudget(data: FormData): Budget | null | { error: string } {
  const choice = String(data.get("budget") ?? "");
  if (choice === "custom") {
    const parsed = parseBudgetRange(
      String(data.get("budgetFrom") ?? ""),
      String(data.get("budgetTo") ?? ""),
    );
    return "error" in parsed ? parsed : parsed.budget;
  }
  if (!choice.includes("-")) return null;
  const [min, max] = choice
    .split("-")
    .map((end) => (end ? Number(end) : undefined));
  return { min, max };
}

function readQuiz(): QuizAnswers {
  const data = new FormData(quizForm);
  const budget = readBudget(data);
  return {
    // A bad range can't get here: question 1 won't move on until it's fixed.
    budget: budget !== null && "error" in budget ? null : budget,
    yearlyMiles: data.get("yearlyMiles") as QuizAnswers["yearlyMiles"],
    roads: data.get("roads") as QuizAnswers["roads"],
    snow: data.get("snow") === "yes",
    priority: data.get("priority") as QuizAnswers["priority"],
  };
}

/** Shows the 5 cars that best fit the answers, each with a button to add it. */
function showQuizResult(): void {
  const result = suggestCars(readQuiz());
  document.querySelector("#quiz-suggestions")!.replaceChildren(
    ...result.suggestions.map(({ car, reason }) => {
      const item = document.createElement("li");
      item.className = "quiz-suggestion";
      const text = document.createElement("div");
      text.append(
        textElement("strong", "quiz-suggestion-name", catalogTitle(car)),
        textElement("span", "quiz-suggestion-reason", reason),
      );
      const add = document.createElement("button");
      add.type = "button";
      add.className = "button-secondary";
      add.textContent = "Add to shortlist";
      add.setAttribute(
        "aria-label",
        `Add a ${catalogTitle(car)} to your shortlist`,
      );
      add.addEventListener("click", () => void addSuggestedCar(car));
      item.append(text, add);
      return item;
    }),
  );
  document
    .querySelector("#quiz-notes")!
    .replaceChildren(
      ...result.notes.map((note) => textElement("li", "", note)),
    );
  quizForm.hidden = true;
  quizResult.hidden = false;
  quizResult
    .querySelector<HTMLButtonElement>(".quiz-suggestion button")
    ?.focus();
}

/** Opens Add a car with a suggested car's year, make, model and type filled in. */
async function addSuggestedCar(car: CatalogCar): Promise<void> {
  quizDialog.close();
  clearAddForm();
  filledFromQuiz = true;
  showManualForm(true);
  openAddForm();
  bodyTypeSelect.value = car.type;
  // Filled in for the user, so it shouldn't narrow the Model list or block a later guess.
  bodyTypeChosenByUser = false;
  renderBrowse();
  await carPicker.fill(
    suggestedYear(car),
    car.make,
    car.nhtsaModel ?? car.model,
  );
  const year = suggestedYear(car);
  const price = typicalPrice(car);
  const miles = typicalMileage(year, new Date().getFullYear());
  priceInput.value = price.toLocaleString("en-US");
  mileageInput.value = miles.toLocaleString("en-US");
  void refreshVersions();
  updateModelPreview();
  formStatus.textContent = `Filled in a typical ${year} ${catalogTitle(car)}: ${formatPrice(price)} and ${formatMileage(miles)}. Change anything to match your listing${locationInput.value === "" ? " and add its ZIP code" : ""}, then press Add.`;
  formStatus.className = "status";
}

quizForm.addEventListener("submit", (event) => {
  event.preventDefault();
  if (quizSteps[quizStep].querySelector("input:checked") === null) {
    quizError.textContent = "Pick an answer to continue.";
    return;
  }
  const budget = readBudget(new FormData(quizForm));
  if (quizStep === 0 && budget !== null && "error" in budget) {
    quizError.textContent = budget.error;
    return;
  }
  if (quizStep < quizSteps.length - 1) showQuizStep(quizStep + 1);
  else showQuizResult();
});
quizBack.addEventListener("click", () => showQuizStep(quizStep - 1));
quizForm.addEventListener("change", (event) => {
  quizError.textContent = "";
  const custom = new FormData(quizForm).get("budget") === "custom";
  quizCustom.hidden = !custom;
  if (
    custom &&
    event.target instanceof HTMLInputElement &&
    event.target.name === "budget"
  )
    document.querySelector<HTMLInputElement>("#budgetFrom")!.focus();
});
document
  .querySelector<HTMLButtonElement>("#nav-quiz-button")!
  .addEventListener("click", openQuiz);
document
  .querySelector<HTMLButtonElement>("#close-quiz-button")!
  .addEventListener("click", () => quizDialog.close());
quizDialog.addEventListener("click", (event) => {
  if (event.target === quizDialog) quizDialog.close();
});
document
  .querySelector<HTMLButtonElement>("#quiz-restart")!
  .addEventListener("click", restartQuiz);
// ---------- Monthly payment calculator (Costs tab) ----------

/** Price, down payment, loan length and rate boxes, and the payment they work out to. */
function paymentCalculator(listing: Listing): HTMLElement {
  const input: LoanInput = loanPlanFor(listing);
  const section = document.createElement("section");
  section.className = "loan";
  section.append(textElement("h3", "loan-heading", "Monthly payment"));

  const form = document.createElement("form");
  form.className = "loan-form";
  form.noValidate = true;
  const fields: {
    name: keyof LoanInput;
    label: string;
    control: HTMLInputElement | HTMLSelectElement;
  }[] = [
    {
      name: "price",
      label: "Price ($)",
      control: loanBox(input.price, "15,000"),
    },
    {
      name: "downPayment",
      label: "Down payment ($)",
      control: loanBox(input.downPayment, "0"),
    },
    {
      name: "months",
      label: "Loan length",
      control: (() => {
        const select = document.createElement("select");
        select.append(
          ...LOAN_MONTHS.map(
            (months) => new Option(`${months} months`, String(months)),
          ),
        );
        select.value = input.months;
        return select;
      })(),
    },
    {
      name: "apr",
      label: "Interest rate (APR %)",
      control: loanBox(input.apr, String(AVERAGE_USED_APR)),
    },
  ];
  for (const field of fields) {
    field.control.id = `loan-${field.name}-${listing.id}`;
    field.control.name = field.name;
    const label = document.createElement("label");
    label.htmlFor = field.control.id;
    label.textContent = field.label;
    const wrapper = document.createElement("div");
    wrapper.className = "loan-field";
    wrapper.append(label, field.control);
    form.append(wrapper);
  }
  form.append(
    textElement(
      "p",
      "loan-note",
      `Rate starts at ${AVERAGE_USED_APR}%, the ${AVERAGE_APR_SOURCE}. Type the rate your lender offers.`,
    ),
  );

  const result = document.createElement("div");
  result.className = "loan-result";
  result.setAttribute("aria-live", "polite");

  const update = () => {
    const typed: LoanInput = {
      price: fields[0].control.value,
      downPayment: fields[1].control.value,
      months: fields[2].control.value,
      apr: fields[3].control.value,
    };
    saveLoanPlan(listing.id, typed);
    const loan = calculateLoan(typed);
    for (const field of fields)
      field.control.toggleAttribute(
        "aria-invalid",
        !loan.ok && loan.errors[field.name] !== undefined,
      );
    if (!loan.ok) {
      result.replaceChildren(
        ...Object.values(loan.errors).map((error) =>
          textElement("p", "error", error),
        ),
      );
      return;
    }
    const { monthly, totalInterest, totalPaid, borrowed } = loan.result;
    const big = textElement("p", "loan-monthly", formatCents(monthly));
    big.append(textElement("span", "", " a month"));
    result.replaceChildren(
      big,
      textElement(
        "p",
        "loan-totals",
        `Borrowing ${formatPrice(borrowed)} · ${formatPrice(totalInterest)} in interest · ${formatPrice(totalPaid)} paid in all`,
      ),
    );
  };
  form.addEventListener("input", update);
  form.addEventListener("change", update);
  form.addEventListener("submit", (event) => event.preventDefault());
  update();
  section.append(form, result);
  return section;
}

/** A car's saved loan and resale numbers, or the calculator's starting values. */
function loanPlanFor(listing: Listing): LoanPlan {
  return (
    listing.loanPlan ?? {
      price: listing.price.toLocaleString("en-US"),
      downPayment: "",
      months: String(DEFAULT_LOAN_MONTHS),
      apr: String(AVERAGE_USED_APR),
      sellYears: "2",
      salePrice: "",
    }
  );
}

/** Saves what was typed in a car's Costs tab, so it's there after a refresh. */
function saveLoanPlan(id: string, changes: Partial<LoanPlan>): void {
  const latest = listings.find((listing) => listing.id === id);
  if (latest === undefined) return;
  const current = loanPlanFor(latest);
  const next = { ...current, ...changes };
  // Opening the tab without typing anything shouldn't save the starting values.
  if (JSON.stringify(next) === JSON.stringify(current)) return;
  saveCarChange(latest.with({ loanPlan: next }));
}

// ---------- Model years (top bar) ----------

/** Each model's years once loaded, by make and model, so reopening doesn't fetch them again. */
const modelYearsCache = new Map<string, Promise<ModelYear[]>>();

/** The car looked up: a year, make and model, and the fueleconomy.gov version if one is known. */
interface ModelYearsCar {
  year: number;
  make: string;
  model: string;
  specsId?: number;
}

/** Every year in range for the car's make and model, one year at a time to go easy on the services. */
function loadModelYears(
  listing: ModelYearsCar,
  onYear: (year: number) => void,
) {
  const first = listing.year - YEARS_BEFORE;
  const last = Math.min(listing.year + YEARS_AFTER, newestModelYear());
  const key = `${first}-${last}|${listing.make.toLowerCase()}|${listing.model.toLowerCase()}`;
  let request = modelYearsCache.get(key);
  if (request === undefined) {
    request = (async () => {
      const years: ModelYear[] = [];
      for (let year = first; year <= last; year++) {
        onYear(year);
        const car = { year, make: listing.make, model: listing.model };
        const [specs, safety] = await Promise.all([
          specsRequest(car, undefined).catch(() => null),
          fetchSafetyFacts(car).catch(() => null),
        ]);
        years.push({
          year,
          specs: specs !== null && specs.length > 0 ? specs : null,
          stars: safety?.stars ?? null,
          ...(specs === null && { specsUnreachable: true as const }),
        });
      }
      return years;
    })();
    modelYearsCache.set(key, request);
    // A failed load, or one with years fueleconomy.gov didn't answer for, can be tried again
    // by reopening the car.
    request
      .then((years) => {
        if (years.some((year) => year.specsUnreachable))
          modelYearsCache.delete(key);
      })
      .catch(() => modelYearsCache.delete(key));
  }
  return request;
}

async function showModelYears(
  listing: ModelYearsCar,
  body: HTMLElement,
): Promise<void> {
  const status = textElement("p", "loan-totals", "Loading model years…");
  body.replaceChildren(status);
  const years = await loadModelYears(listing, (year) => {
    status.textContent = `Loading ${year}…`;
  });
  // A newer pick may have started while this one loaded; only the latest one draws.
  if (body.dataset.car !== modelYearsKey(listing)) return;
  const problem = modelYearsProblem(years);
  if (problem !== null) {
    body.replaceChildren(textElement("p", "loan-totals", problem));
    return;
  }
  const keys = versionKeys(years);
  // Start on the version picked for the car, else the most common one in its year.
  const own = years.find((y) => y.year === listing.year)?.specs ?? [];
  const picked = own.find((s) => s.id === listing.specsId);
  const ownKeys = versionKeys([
    { year: listing.year, specs: own, stars: null },
  ]);
  const start = picked ? versionKey(picked) : (ownKeys[0] ?? keys[0]);

  const select = document.createElement("select");
  select.id = "model-years-version";
  select.append(...keys.map((key) => new Option(key, key)));
  select.value = start;
  const label = document.createElement("label");
  label.htmlFor = select.id;
  label.textContent = "Engine and drive";
  const pick = document.createElement("div");
  pick.className = "loan-field model-years-pick";
  pick.append(label, select);
  const result = document.createElement("div");
  result.setAttribute("aria-live", "polite");
  const draw = () =>
    result.replaceChildren(...modelYearsView(listing, years, select.value));
  select.addEventListener("change", draw);
  body.replaceChildren(
    pick,
    textElement(
      "p",
      "loan-totals",
      "From fueleconomy.gov and NHTSA. A version covers every trim with that engine and drive; features like CarPlay aren't in this data.",
    ),
    result,
  );
  draw();
}

/** What a newer year gets, then each year with its changes, the car's own year marked. */
function modelYearsView(
  listing: ModelYearsCar,
  years: readonly ModelYear[],
  key: string,
): HTMLElement[] {
  const timeline = versionTimeline(years, key);
  const gains = newerYearGains(timeline, listing.year);
  const parts: HTMLElement[] = [];
  if (gains.length > 0) {
    const box = document.createElement("div");
    box.className = "model-years-gains";
    box.append(
      textElement(
        "strong",
        "",
        `What changes if you pay more for a newer one than a ${listing.year}:`,
      ),
    );
    const list = document.createElement("ul");
    list.append(...gains.map((gain) => textElement("li", "", gain)));
    box.append(list);
    parts.push(box);
  }
  const list = document.createElement("ol");
  list.className = "model-years-list";
  for (const y of timeline) {
    const item = document.createElement("li");
    item.className = `model-year${y.changes.length > 0 ? " has-changes" : ""}${y.year === listing.year ? " is-this-car" : ""}`;
    const head = document.createElement("div");
    head.className = "model-year-head";
    head.append(textElement("strong", "", String(y.year)));
    if (y.year === listing.year)
      head.append(textElement("span", "model-year-tag", "Your pick"));
    head.append(
      textElement(
        "span",
        "model-year-facts",
        !y.known
          ? "No data"
          : !y.offered
            ? "Not offered"
            : [
                y.transmissions.join(" or "),
                y.mpg === null ? null : `${y.mpg} mpg`,
                starText(y.stars),
              ]
                .filter(Boolean)
                .join(" · "),
      ),
    );
    item.append(head);
    if (y.changes.length > 0) {
      const changes = document.createElement("ul");
      changes.append(...y.changes.map((c) => textElement("li", "", c)));
      item.append(changes);
    }
    list.append(item);
  }
  parts.push(list);
  return parts;
}

function modelYearsKey(car: ModelYearsCar): string {
  return `${car.year}|${car.make}|${car.model}`;
}

const modelYearsDialog = document.querySelector<HTMLDialogElement>(
  "#model-years-dialog",
)!;
const myMake = document.querySelector<HTMLSelectElement>("#my-make")!;
const myYear = document.querySelector<HTMLSelectElement>("#my-year")!;
const myModel = document.querySelector<HTMLSelectElement>("#my-model")!;
const myResult = document.querySelector<HTMLDivElement>("#my-result")!;
/** fueleconomy.gov's records start in 1984. */
const FIRST_SPECS_YEAR = 1984;
let latestModelList = 0;

/** Opens Model years with empty pickers, for a car that doesn't need to be saved. */
function openModelYears(): void {
  if (myMake.options.length === 0) {
    myMake.append(
      new Option("Choose make", ""),
      ...POPULAR_MAKES.map((make) => new Option(make, make)),
    );
    myYear.append(new Option("Choose year", ""));
    for (let year = newestModelYear(); year >= FIRST_SPECS_YEAR; year--)
      myYear.append(new Option(String(year), String(year)));
    resetModelList("Choose make and year first");
  }
  if (!modelYearsDialog.open) modelYearsDialog.showModal();
  if (myMake.value === "") myMake.focus();
}

function resetModelList(placeholder: string): void {
  myModel.replaceChildren(new Option(placeholder, ""));
  myModel.disabled = true;
}

/** Loads the models NHTSA lists for the picked make and year. */
async function loadModelList(): Promise<void> {
  const request = ++latestModelList;
  myResult.replaceChildren();
  delete myResult.dataset.car;
  if (myMake.value === "" || myYear.value === "") {
    resetModelList("Choose make and year first");
    return;
  }
  resetModelList("Loading models…");
  try {
    const models = await fetchModels(myMake.value, myYear.value);
    if (request !== latestModelList) return;
    if (models.length === 0) {
      resetModelList(`No ${myYear.value} ${myMake.value} models found`);
      return;
    }
    myModel.replaceChildren(
      new Option("Choose model", ""),
      ...models.map((model) => new Option(model, model)),
    );
    myModel.disabled = false;
    myModel.focus();
  } catch {
    if (request !== latestModelList) return;
    resetModelList("Couldn't load models. Are you online?");
  }
}

function showPickedModel(): void {
  if (myModel.value === "") {
    myResult.replaceChildren();
    return;
  }
  const car = {
    year: Number(myYear.value),
    make: myMake.value,
    model: myModel.value,
  };
  myResult.dataset.car = modelYearsKey(car);
  void showModelYears(car, myResult);
}

myMake.addEventListener("change", () => void loadModelList());
myYear.addEventListener("change", () => void loadModelList());
myModel.addEventListener("change", showPickedModel);
document
  .querySelector<HTMLButtonElement>("#nav-model-years-button")!
  .addEventListener("click", openModelYears);
document
  .querySelector<HTMLButtonElement>("#close-model-years-button")!
  .addEventListener("click", () => modelYearsDialog.close());
modelYearsDialog.addEventListener("click", (event) => {
  if (event.target === modelYearsDialog) modelYearsDialog.close();
});

// ---------- Dealer listings (Add a car's search) ----------

/** A search for one make and model near a ZIP. */
interface DealerSearch {
  make: string;
  model: string;
  zip: string;
  radius: number;
  start: number;
}
const FIND_PAGE_SIZE = 20;
/** Cardog's free searches left at which Find cars starts saying how many remain. */
const LOW_CREDITS = 10;

/**
 * Dealer-listing results on a page: runs a search, shows its cars nearest first with
 * "Show more" for the next page, and gives each car the page's own button (Save, or Use this car).
 */
function dealerResults(parts: {
  results: HTMLUListElement;
  summary: HTMLElement;
  error: HTMLElement;
  more: HTMLButtonElement;
  button: HTMLButtonElement;
  action: (car: FoundCar) => HTMLElement;
  /** The type picked to narrow the results to, or "" for every type. */
  shownType?: () => BodyType | "";
  /** True for a listing the user hasn't seen before in this saved search. */
  isNew?: (car: FoundCar) => boolean;
  /** Called with the listings after each page is shown, to remember them as seen. */
  onShown?: (cars: readonly FoundCar[]) => void;
}) {
  /** The search being shown, so "Show more" asks for its next page. */
  let current: DealerSearch | null = null;
  /** Counts searches, so a slow answer can't replace a newer one. */
  let latest = 0;
  /** The listings shown, by id (the VIN). */
  const cars = new Map<string, FoundCar>();
  /** Where the searched ZIP is, to work out how far each dealer is. */
  let origin: CarLocation | undefined;
  /** How many listings match the search in all, from auto.dev (Cardog gives a lower bound). */
  let total = 0;
  /** From Cardog, which doesn't count matches: whether another page may follow. */
  let more: boolean | undefined;
  /** Cardog's free searches left this month, when it said. */
  let creditsLeft: number | undefined;

  /** Draws the cars (of the picked type, if any) and says how many there are. */
  function render(): void {
    const type = parts.shownType?.() ?? "";
    const shown = [...cars.values()].filter(
      (car) => type === "" || bodyTypeFor(car.bodyType) === type,
    );
    parts.results.replaceChildren(
      ...shown.map((car) =>
        foundCarItem(car, parts.action(car), parts.isNew?.(car) ?? false),
      ),
    );
    if (current === null) return;
    const { make, model, radius, zip } = current;
    const searched = `used ${make} ${model} listings within ${radius} miles of ${zip}`;
    const typeName = type === "" ? "" : BODY_TYPE_NAMES[type].many;
    // "convertibles" mid-sentence, but "SUVs" stays as it is.
    const typeWord = /^[A-Z][a-z]/.test(typeName)
      ? typeName.toLowerCase()
      : typeName;
    // Cardog asks to be named with its listings; when its free searches run low, say so.
    const source =
      provider === "cardog"
        ? ` Listings from Cardog.${creditsLeft !== undefined && creditsLeft <= LOW_CREDITS ? ` ${creditsLeft} free ${creditsLeft === 1 ? "search" : "searches"} left this month.` : ""}`
        : "";
    parts.summary.textContent =
      (total === 0 || (more !== undefined && cars.size === 0)
        ? `No ${searched}. Try a wider distance, or check the spelling.`
        : type === "" || shown.length === cars.size
          ? more !== undefined
            ? `Showing ${cars.size} ${searched}, nearest first.`
            : `Showing ${cars.size} of ${total.toLocaleString("en-US")} ${searched}, nearest first.`
          : shown.length === 0
            ? `None of the ${cars.size} ${searched} shown so far are ${typeWord}. Tap ${typeName} again to see them all.`
            : `Showing ${shown.length} ${typeWord} of the ${cars.size} ${searched} shown so far, nearest first.`) +
      source;
  }

  async function run(): Promise<void> {
    if (current === null) return;
    const search = current;
    const request = ++latest;
    parts.button.disabled = true;
    parts.more.hidden = true;
    parts.summary.textContent = "Searching dealer listings…";
    // Cardog searches around a spot, so the ZIP is looked up first (free, from OpenStreetMap),
    // and a ZIP that can't be found never spends a search.
    if (provider === "cardog" && search.start === 0) {
      const resolved = await resolveLocation(search.zip, undefined);
      if (request !== latest) return;
      origin = "error" in resolved ? undefined : resolved.location;
      if (origin === undefined) {
        parts.button.disabled = false;
        parts.summary.textContent = "";
        parts.error.textContent = `Couldn't find where ${search.zip} is. Check the ZIP code and try again.`;
        return;
      }
    }
    const result = !dealerSearch
      ? { error: DEALER_DATA_COMING_SOON }
      : await searchCars(
          provider === "cardog" && origin
            ? { ...search, at: { lat: origin.lat, lon: origin.lon } }
            : search,
        );
    if (request !== latest) return;
    if ("error" in result) {
      parts.button.disabled = false;
      parts.summary.textContent = "";
      parts.error.textContent = result.error;
      return;
    }
    parts.error.textContent = "";
    if (search.start === 0 && provider !== "cardog") {
      const resolved = await resolveLocation(search.zip, undefined);
      if (request !== latest) return;
      origin = "error" in resolved ? undefined : resolved.location;
    }
    for (const car of result.cars) cars.set(car.id, await placedByZip(car));
    if (request !== latest) return;
    // Each page joins the ones already shown, and the whole list stays nearest first.
    const sorted = nearestFirst([...cars.values()], origin);
    cars.clear();
    for (const car of sorted) cars.set(car.id, car);
    total = result.total;
    more = result.more;
    creditsLeft = result.creditsLeft ?? creditsLeft;
    // Search stays off until the listings are all placed and shown.
    parts.button.disabled = false;
    // Remembered first, so a search saved while loading doesn't flag its own listings.
    parts.onShown?.([...cars.values()]);
    render();
    // Some listings are left out (no price or miles), so count pages, not cars shown.
    parts.more.hidden =
      result.more !== undefined
        ? !result.more
        : search.start + FIND_PAGE_SIZE >= result.total ||
          result.cars.length === 0;
  }

  parts.more.addEventListener("click", () => {
    if (current === null) return;
    current = { ...current, start: current.start + FIND_PAGE_SIZE };
    void run();
  });

  return {
    /** Starts a new search, or shows what's wrong with it. */
    search(search: Omit<DealerSearch, "start"> | { error: string }): void {
      if ("error" in search) {
        parts.error.textContent = search.error;
        return;
      }
      parts.error.textContent = "";
      current = { ...search, start: 0 };
      cars.clear();
      parts.results.replaceChildren();
      void run();
    },
    /**
     * Redraws the cars: after a type is picked, or since a car removed from the shortlist
     * can be saved again.
     */
    redraw: render,
    /** Empties the results, for a fresh search. */
    clear(): void {
      current = null;
      latest++;
      cars.clear();
      parts.results.replaceChildren();
      parts.summary.textContent = "";
      parts.error.textContent = "";
      parts.more.hidden = true;
      parts.button.disabled = false;
    },
    /** The search showing and its listings, to save it with what's been seen. */
    showing(): { search: DealerSearch | null; ids: string[] } {
      return { search: current, ids: [...cars.keys()] };
    },
  };
}

/**
 * A Make dropdown and a Model dropdown for a dealer search. The models are every one NHTSA
 * lists for the make, in any year, since a used car can be any age.
 */
function makeModelPicker(
  makeSelect: HTMLSelectElement,
  modelSelect: HTMLSelectElement,
  wantedType: () => BodyType | "",
) {
  /** Lists the makes that sell the wanted type (all of them with no type), keeping the pick. */
  function listMakes(): void {
    const type = wantedType();
    const previous = makeSelect.value;
    const makes = type === "" ? POPULAR_MAKES : makesFor(type);
    makeSelect.replaceChildren(
      new Option("Choose make", ""),
      ...makes.map((make) => new Option(make, make)),
    );
    makeSelect.value = makes.includes(previous) ? previous : "";
  }
  listMakes();
  modelSelect.append(new Option("Pick a make first", ""));
  /** Counts make changes, so a slow model list can't replace a newer one. */
  let latest = 0;
  async function listModels(): Promise<void> {
    const request = ++latest;
    const make = makeSelect.value;
    const previous = modelSelect.value;
    modelSelect.disabled = true;
    modelSelect.replaceChildren(
      new Option(make === "" ? "Pick a make first" : "Loading models…", ""),
    );
    if (make === "") return;
    let models: string[];
    try {
      models = await fetchModelsAnyYear(make);
    } catch {
      models = [];
    }
    if (request !== latest) return;
    const type = wantedType();
    const shown =
      type === ""
        ? models
        : models.filter((model) =>
            typesOfModel(
              make,
              model,
              nhtsaCategories(make, ANY_YEAR, model),
            ).includes(type),
          );
    const typeName = type === "" ? "" : BODY_TYPE_NAMES[type].many;
    modelSelect.replaceChildren(
      new Option(
        models.length === 0
          ? "Couldn't load models. Pick the make again."
          : shown.length === 0
            ? `No ${make} ${typeName} found`
            : "Choose model",
        "",
      ),
      ...shown.map((model) => new Option(model, model)),
    );
    modelSelect.disabled = shown.length === 0;
    modelSelect.value = shown.includes(previous) ? previous : "";
  }
  makeSelect.addEventListener("change", async () => {
    await listModels();
    if (!modelSelect.disabled) modelSelect.focus();
  });
  return {
    /** Narrows both lists to the type just picked (or widens them when it's cleared). */
    refresh(): void {
      listMakes();
      void listModels();
    },
    /** Back to no make and no model. */
    reset(): void {
      listMakes();
      makeSelect.value = "";
      void listModels();
    },
    /** Picks a make and model, as if chosen by hand (for a saved search). */
    async set(make: string, model: string): Promise<void> {
      listMakes();
      makeSelect.value = make;
      await listModels();
      modelSelect.value = model;
    },
    /** The picked make and model, or what's still missing. */
    read(): { make: string; model: string } | { error: string } {
      if (makeSelect.value === "") return { error: "Pick a make." };
      if (modelSelect.value === "") return { error: "Pick a model." };
      return { make: makeSelect.value, model: modelSelect.value };
    },
    /** Puts the cursor on the first dropdown still to pick. */
    focus(): void {
      (makeSelect.value === "" ? makeSelect : modelSelect).focus();
    },
  };
}

/** Checks a ZIP and distance typed with a search, or says what's wrong. */
function zipAndDistance(
  zipInput: HTMLInputElement,
  radiusSelect: HTMLSelectElement,
): { zip: string; radius: number } | { error: string } {
  const zip = zipInput.value.trim();
  return isZipCode(zip)
    ? { zip, radius: Number(radiusSelect.value) }
    : { error: "Enter a 5-digit ZIP code." };
}

/** Where a dealer is, from the ZIP code when auto.dev didn't give its spot. */
const zipSpots = new Map<string, CarLocation | undefined>();
async function placedByZip(car: FoundCar): Promise<FoundCar> {
  if (dealerLocation(car) !== undefined || !car.zip || !isZipCode(car.zip))
    return car;
  if (!zipSpots.has(car.zip)) {
    const resolved = await resolveLocation(car.zip, undefined);
    zipSpots.set(car.zip, "error" in resolved ? undefined : resolved.location);
  }
  const spot = zipSpots.get(car.zip);
  return spot ? { ...car, latitude: spot.lat, longitude: spot.lon } : car;
}

/** One dealer listing: photo, name, price and miles, dealer, View listing and the page's button. */
function foundCarItem(
  car: FoundCar,
  action: HTMLElement,
  isNew = false,
): HTMLLIElement {
  const item = document.createElement("li");
  item.className = "found-car";
  item.dataset.foundId = car.id;
  if (isNew) item.append(textElement("span", "found-new", "New"));
  if (car.photo) {
    const image = document.createElement("img");
    image.className = "found-photo";
    image.alt = foundTitle(car);
    image.loading = "lazy";
    // Many photo hosts refuse requests that say which site is asking.
    image.referrerPolicy = "no-referrer";
    image.addEventListener("error", () => image.remove());
    image.src = car.photo;
    item.append(image);
  }
  const body = document.createElement("div");
  body.className = "found-body";
  const numbers = document.createElement("p");
  numbers.className = "tile-numbers";
  numbers.append(
    textElement("span", "tile-price", formatPrice(car.price)),
    textElement("span", "tile-miles", formatMileage(car.miles)),
  );
  body.append(
    textElement("h3", "tile-title", foundTitle(car)),
    numbers,
    textElement("p", "tile-place", dealerLine(car)),
  );
  const actions = document.createElement("div");
  actions.className = "found-actions";
  if (car.listingUrl) {
    const link = document.createElement("a");
    link.className = "button-secondary found-link";
    link.href = car.listingUrl;
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    link.textContent = "View listing ↗";
    link.setAttribute(
      "aria-label",
      `View the ${foundTitle(car)} on the dealer's site`,
    );
    actions.append(link);
  }
  actions.append(action);
  body.append(actions);
  item.append(body);
  return item;
}

/** Add a car's button: fills the form with the listing, to check before saving. */
function useFoundButton(car: FoundCar): HTMLButtonElement {
  const use = document.createElement("button");
  use.type = "button";
  use.className = "button-primary found-save";
  const saved = isSaved(car, listings);
  use.textContent = saved ? "Saved ✓" : "Use this car";
  use.disabled = saved;
  use.setAttribute(
    "aria-label",
    `Fill in the form with the ${foundTitle(car)}`,
  );
  use.addEventListener("click", () => void fillFromFound(car));
  return use;
}

// ---------- Add a car from a dealer listing ----------

const addSearchForm =
  document.querySelector<HTMLFormElement>("#add-search-form")!;
/** The type picked with Add a car's tiles, which narrows the dealer search and the form. */
const addPageType = () => bodyTypeSelect.value as BodyType | "";
const addSearchCar = makeModelPicker(
  document.querySelector<HTMLSelectElement>("#add-search-make")!,
  document.querySelector<HTMLSelectElement>("#add-search-model")!,
  () => (bodyTypeChosenByUser ? addPageType() : ""),
);
const addSearchZip =
  document.querySelector<HTMLInputElement>("#add-search-zip")!;
const addSearchRadius =
  document.querySelector<HTMLSelectElement>("#add-search-radius")!;
const addSearch = dealerResults({
  results: document.querySelector<HTMLUListElement>("#add-search-results")!,
  summary: document.querySelector<HTMLElement>("#add-search-summary")!,
  error: document.querySelector<HTMLElement>("#add-search-error")!,
  more: document.querySelector<HTMLButtonElement>("#add-search-more")!,
  button: document.querySelector<HTMLButtonElement>("#add-search-button")!,
  action: useFoundButton,
  shownType: () => (bodyTypeChosenByUser ? addPageType() : ""),
  isNew: (car) => activeSaved !== null && !seenBefore.has(car.id),
  onShown: (cars) => rememberSeen(cars.map((car) => car.id)),
});

// ---------- Saved searches (Add a car's dealer search) ----------

let savedSearches = loadSavedSearches();
/** The saved search being shown, so its listings are marked seen and new ones flagged. */
let activeSaved: string | null = null;
/** Listings seen before this search was opened: anything else gets a "New" badge. */
let seenBefore = new Set<string>();
/** True when the search was saved while showing: what it shows was seen, not new. */
let savedWhileShowing = false;
const saveSearchButton = document.querySelector<HTMLButtonElement>(
  "#save-search-button",
)!;
const saveSearchForm =
  document.querySelector<HTMLFormElement>("#save-search-form")!;
const saveSearchName =
  document.querySelector<HTMLInputElement>("#save-search-name")!;

/** The filters picked right now, or what's missing to search. */
function currentSearchFilters(): SearchFilters | { error: string } {
  const car = addSearchCar.read();
  if ("error" in car) return car;
  const area = zipAndDistance(addSearchZip, addSearchRadius);
  if ("error" in area) return area;
  return {
    type: bodyTypeChosenByUser ? addPageType() : "",
    ...car,
    ...area,
  };
}

/** Saves which listings this saved search has shown, so they aren't "New" next time. */
function rememberSeen(ids: readonly string[]): void {
  const search = savedSearches.find((saved) => saved.id === activeSaved);
  if (!search) return;
  if (savedWhileShowing) for (const id of ids) seenBefore.add(id);
  savedSearches = savedSearches.map((saved) =>
    saved.id === search.id ? markSeen(saved, ids) : saved,
  );
  saveSavedSearches(savedSearches);
}

/** Starts showing a saved search's listings: anything it hasn't shown before is new. */
function activateSaved(search: SavedSearch | undefined): void {
  activeSaved = search?.id ?? null;
  seenBefore = new Set(search?.seen ?? []);
  savedWhileShowing = false;
  renderSavedSearches();
}

/** The row of saved searches: open one, or delete it with ×. */
function renderSavedSearches(): void {
  const box = document.querySelector<HTMLDivElement>("#saved-searches")!;
  box.hidden = savedSearches.length === 0;
  document.querySelector("#saved-search-list")!.replaceChildren(
    ...savedSearches.map((search) => {
      const item = document.createElement("li");
      item.className = "saved-search";
      const open = document.createElement("button");
      open.type = "button";
      open.className = "saved-search-open";
      open.textContent = search.name;
      open.setAttribute("aria-pressed", String(search.id === activeSaved));
      open.addEventListener("click", () => void openSavedSearch(search.id));
      const remove = document.createElement("button");
      remove.type = "button";
      remove.className = "saved-search-delete";
      remove.textContent = "×";
      remove.setAttribute(
        "aria-label",
        `Delete the saved search ${search.name}`,
      );
      remove.addEventListener("click", () => {
        savedSearches = savedSearches.filter((saved) => saved.id !== search.id);
        saveSavedSearches(savedSearches);
        if (activeSaved === search.id) activateSaved(undefined);
        renderSavedSearches();
        showToast(`Deleted the saved search “${search.name}”.`);
      });
      item.append(open, remove);
      return item;
    }),
  );
}

/** Fills in a saved search's filters and runs it, flagging listings it hasn't shown before. */
async function openSavedSearch(id: string): Promise<void> {
  const search = savedSearches.find((saved) => saved.id === id);
  if (!search) return;
  bodyTypeSelect.value = search.type;
  bodyTypeChosenByUser = search.type !== "";
  renderBrowse();
  carPicker.refreshModels();
  addSearchZip.value = search.zip;
  addSearchRadius.value = String(search.radius);
  saveLastSearchZip(search.zip);
  activateSaved(search);
  setText("#add-search-summary", `Opening “${search.name}”…`);
  // The model list loads for the make first, so the model can be picked from it.
  await addSearchCar.set(search.make, search.model);
  addSearch.search({
    make: search.make,
    model: search.model,
    zip: search.zip,
    radius: search.radius,
  });
}

saveSearchButton.addEventListener("click", () => {
  // Without dealer listings a saved search could never run, so don't ask for its filters.
  if (!dealerSearch) {
    setText(
      "#add-search-error",
      `${DEALER_DATA_COMING_SOON} Saved searches run on them, so there's nothing to save yet.`,
    );
    return;
  }
  const filters = currentSearchFilters();
  if ("error" in filters) {
    setText("#add-search-error", `${filters.error} Then save the search.`);
    return;
  }
  setText("#add-search-error", "");
  saveSearchName.value = defaultSearchName(
    filters,
    filters.type === "" ? undefined : BODY_TYPE_NAMES[filters.type].many,
  );
  saveSearchForm.hidden = false;
  saveSearchButton.setAttribute("aria-expanded", "true");
  saveSearchName.focus();
  saveSearchName.select();
});

function closeSaveSearch(): void {
  saveSearchForm.hidden = true;
  saveSearchButton.setAttribute("aria-expanded", "false");
  setText("#save-search-error", "");
}

document
  .querySelector<HTMLButtonElement>("#save-search-cancel")!
  .addEventListener("click", closeSaveSearch);

saveSearchForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const filters = currentSearchFilters();
  if ("error" in filters) {
    setText("#save-search-error", filters.error);
    return;
  }
  // The listings already on screen for these filters count as seen.
  const { search: showing, ids } = addSearch.showing();
  const onScreen =
    showing !== null && sameFilters(filters, { ...showing, type: filters.type })
      ? ids
      : [];
  const result = addSavedSearch(
    savedSearches,
    saveSearchName.value,
    filters,
    onScreen,
    `search-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
  );
  if ("error" in result) {
    setText("#save-search-error", result.error);
    return;
  }
  savedSearches = result.searches;
  const kept = saveSavedSearches(savedSearches);
  activateSaved(result.saved);
  // These listings were already in front of the user (or still loading): none is new.
  savedWhileShowing = true;
  addSearch.redraw();
  closeSaveSearch();
  showToast(
    kept
      ? `Saved the search “${result.saved.name}”.`
      : `Saved “${result.saved.name}”, but this browser won't keep it after a refresh.`,
  );
});

renderSavedSearches();

/**
 * Add another car → Find similar cars: opens Add a car with the dealer search filled in from
 * the saved car (its type, make, model and dealer's ZIP, or the ZIP last searched when it has
 * none), ready to change before pressing Search, to find a second car to compare.
 */
async function findSimilarCars(car: Listing): Promise<void> {
  openAddForm();
  similarFrom = car.id;
  clearAddForm();
  addSearch.clear();
  activateSaved(undefined);
  bodyTypeSelect.value = car.bodyType ?? "";
  bodyTypeChosenByUser = car.bodyType !== undefined;
  renderBrowse();
  carPicker.refreshModels();
  // Near the saved car's own dealer, or the usual search ZIP when the car has none.
  const carZip = car.location?.label ?? "";
  addSearchZip.value = isZipCode(carZip) ? carZip : (loadLastSearchZip() ?? "");
  const note = document.querySelector<HTMLElement>("#similar-note")!;
  setText(
    "#similar-text",
    `Cars like your ${car.title}${car.bodyType ? ` (${BODY_TYPE_NAMES[car.bodyType].one.toLowerCase()})` : ""}. Change anything and search again.`,
  );
  note.hidden = false;
  await addSearchCar.set(car.make, car.model);
  document
    .querySelector("#add-search-heading")
    ?.scrollIntoView({ behavior: "smooth", block: "start" });
  // Search right away so the results show; the filters can still be changed and searched again.
  if (addSearchZip.value !== "") addSearchForm.requestSubmit();
  else addSearchZip.focus({ preventScroll: true });
}

document
  .querySelector<HTMLButtonElement>("#similar-clear")!
  .addEventListener("click", () => {
    clearAddForm();
    addSearch.clear();
    addSearchCar.reset();
    addSearchZip.value = "";
    similarFrom = null;
  });

addSearchForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const car = addSearchCar.read();
  const area = zipAndDistance(addSearchZip, addSearchRadius);
  saveLastSearchZip(addSearchZip.value.trim());
  // Searching by hand with a saved search's filters still flags what's new.
  const filters = currentSearchFilters();
  activateSaved(
    "error" in filters
      ? undefined
      : savedSearches.find((saved) => sameFilters(saved, filters)),
  );
  addSearch.search(
    "error" in car ? car : "error" in area ? area : { ...car, ...area },
  );
});

const manualForm = document.querySelector<HTMLDivElement>("#manual-form")!;
const addManuallyLink =
  document.querySelector<HTMLButtonElement>("#add-manually")!;

/** Opens (or tucks away) the form for typing a car in by hand. */
function showManualForm(open: boolean): void {
  manualForm.hidden = !open;
  addManuallyLink.setAttribute("aria-expanded", String(open));
  addManuallyLink.textContent = open ? "Hide the form" : "Add manually";
}

if (!dealerSearch) {
  setText(
    ".add-search .browse-hint",
    `${DEALER_DATA_COMING_SOON} Until then, add the car you found with the form below.`,
  );
  showManualForm(true);
}
if (!dealerData)
  setText(
    "#priority-note",
    `Price and mileage are scored 1–10 against real listings of the same model near each car. ${extrasMissing} Until then, cars have no price or mileage score, so use Year here. Pick a From year alone for one year, or a To year too for a range.`,
  );

addManuallyLink.addEventListener("click", () => {
  const open = manualForm.hidden === true;
  showManualForm(open);
  if (open) {
    manualForm.scrollIntoView({ behavior: "smooth", block: "start" });
    carPicker.activeControl("year").focus({ preventScroll: true });
  }
});

/** Fills Add a car with a dealer listing: year, make, model, type, price, miles and ZIP. */
async function fillFromFound(car: FoundCar): Promise<void> {
  clearAddForm();
  pendingFound = car;
  // The form shows what was filled in, to check before saving.
  showManualForm(true);
  const bodyType = bodyTypeFor(car.bodyType);
  if (bodyType) bodyTypeSelect.value = bodyType;
  // Filled in for the user, so it shouldn't narrow the Model list.
  bodyTypeChosenByUser = false;
  renderBrowse();
  await carPicker.fill(car.year, car.make, pickerModel(car));
  priceInput.value = car.price.toLocaleString("en-US");
  mileageInput.value = car.miles.toLocaleString("en-US");
  locationInput.value = car.zip && isZipCode(car.zip) ? car.zip : "";
  void refreshVersions();
  updateModelPreview();
  formStatus.textContent = `Filled in the ${foundTitle(car)} from ${car.dealerName ?? "the dealer"}. Check it over, then press Save car. Its photo and link come along.`;
  formStatus.className = "status";
  form.scrollIntoView({ behavior: "smooth", block: "start" });
}

/** Cars already checked this visit for features their listing or VIN confirm. */
const featuresAsked = new Set<string>();

/**
 * For each car saved from a dealer listing, fills in the must-haves its own listing shows
 * (AWD from the drivetrain, a third row from 7+ seats) and the ones NHTSA lists as standard
 * for its VIN, saying where each came from. Answers the user set are never changed.
 */
async function addConfirmedFeatures(): Promise<void> {
  for (const car of listings) {
    const vin = car.found?.vin;
    if (!vin || featuresAsked.has(car.id)) continue;
    featuresAsked.add(car.id);
    let facts: { drivetrain?: string; seats?: number } | undefined;
    if (dealerData && !car.found?.factsChecked)
      facts = await fetchListingFacts(vin);
    let check: VinCheck | undefined;
    if (!car.vinCheck && vinError(vin) === null)
      try {
        check = await checkVin(vin, todayString());
      } catch {
        // NHTSA can't be reached right now; the listing still counts.
      }
    if (facts === undefined && check === undefined) continue;
    const latest = listings.find((other) => other.id === car.id);
    if (!latest) continue;
    let updated = latest;
    if (facts)
      updated = updated.with({
        found: {
          ...updated.found,
          drivetrain: facts.drivetrain,
          seats: facts.seats,
          factsChecked: true,
        },
        ...fillAnswers(updated, featuresFromListing(facts), "listing"),
      });
    if (check && vinMatches(check, updated))
      updated = updated.with({
        vinCheck: check,
        ...fillAnswers(updated, standardFeatures(check), "vin"),
      });
    listings = listings.map((other) => (other.id === car.id ? updated : other));
    saveListings(listings);
    renderListings();
  }
}

/** How long a car's scores are kept before they're looked up again. */
const MARKET_SCORES_DAYS = 14;
/** Cars already scored this visit, as they were then, so each is only asked once. */
const marketAsked = new Set<string>();

/**
 * Scores each saved car against real listings near it (price, mileage and year), when it has
 * no scores, old ones, or ones for a different price, mileage, year, ZIP or type, and saves
 * them with the car.
 */
async function addMarketScores(): Promise<void> {
  if (!dealerData) return;
  const staleBefore = new Date(Date.now() - MARKET_SCORES_DAYS * 86_400_000)
    .toISOString()
    .slice(0, 10);
  for (const car of listings) {
    const asked = `${car.id}|${JSON.stringify(marketBasis(car))}`;
    if (marketAsked.has(asked)) continue;
    const saved = car.marketScores;
    if (
      saved &&
      saved.date >= staleBefore &&
      !basisChanged(car, saved.basis) &&
      hasScoreDetails(saved)
    )
      continue;
    marketAsked.add(asked);
    const scores = await fetchMarketScores(car);
    if (scores === undefined) continue;
    // The car may have been removed or changed while waiting.
    const current = listings.find((other) => other.id === car.id);
    if (!current || basisChanged(current, scores.basis)) continue;
    listings = listings.map((other) =>
      other.id === car.id
        ? other.with({ marketScores: { ...scores, date: todayString() } })
        : other,
    );
    saveListings(listings);
    renderListings();
  }
}

// ---------- Why this score? ----------

const whyDialog = document.querySelector<HTMLDialogElement>("#why-dialog")!;
const whyBody = document.querySelector<HTMLDivElement>("#why-body")!;
document
  .querySelector<HTMLButtonElement>("#close-why-button")!
  .addEventListener("click", () => whyDialog.close());
whyDialog.addEventListener("click", (event) => {
  if (event.target === whyDialog) whyDialog.close();
});

/** Opens "Why this score?" for one car's price or mileage score. */
function openWhy(listingId: string, which: ScoredPriority): void {
  const car = listings.find((listing) => listing.id === listingId);
  if (!car) return;
  setText(
    "#why-heading",
    `Why ${FACTOR_LABELS[which]} ${car.marketScores?.[which]?.score ?? "–"}?`,
  );
  whyBody.replaceChildren(...whyContent(car, which));
  if (!whyDialog.open) whyDialog.showModal();
}

/**
 * How the car compares with the similar listings: how many it beats out of how many, what
 * counted as similar, the range seen, and a few of the listings with dealer links.
 */
function whyContent(car: Listing, which: ScoredPriority): HTMLElement[] {
  const score = car.marketScores?.[which];
  const isPrice = which === "price";
  const mine = isPrice ? formatPrice(car.price) : formatMileage(car.mileage);
  if (score === undefined)
    return [
      textElement(
        "p",
        "",
        dealerData
          ? "CarPick is still looking up similar listings for this car. Try again in a moment."
          : `${extrasMissing} Market scores come from them, so this car doesn't have one yet.`,
      ),
    ];
  const parts: HTMLElement[] = [];
  const where =
    score.radius === null
      ? "anywhere in the US"
      : `within ${score.radius} miles of ${car.location?.label ?? "the car"}`;
  if (score.score === null) {
    parts.push(
      textElement(
        "p",
        "why-lead",
        `CarPick found only ${score.listings} similar ${score.listings === 1 ? "listing" : "listings"} ${where}, and needs at least 5 to give a score.`,
      ),
    );
  } else {
    const total = score.listings.toLocaleString("en-US");
    const beaten = (score.beaten ?? 0).toLocaleString("en-US");
    parts.push(
      textElement(
        "p",
        "why-lead",
        isPrice
          ? `Your ${mine} asks less than ${beaten} of ${total} similar listings ${where}.`
          : `Your ${mine} is fewer than ${beaten} of ${total} similar listings ${where}.`,
      ),
      textElement(
        "p",
        "why-scale",
        `That's ${score.score} out of 10: 10 means ${isPrice ? "cheaper" : "fewer miles"} than almost all of them, 1 means ${isPrice ? "pricier" : "more miles"} than almost all.`,
      ),
    );
  }
  if (score.similar) parts.push(similarList(car, score.similar, which));
  if (score.seen) {
    const show = (value: number) =>
      isPrice ? formatPrice(value) : formatMileage(value);
    parts.push(
      textElement(
        "p",
        "why-range",
        `Of the ${score.seen.from} listings CarPick looked at closely, ${isPrice ? "prices" : "mileage"} ran from ${show(score.seen.low)} to ${show(score.seen.high)}, with ${show(score.seen.middle)} in the middle. Yours: ${mine}.`,
      ),
    );
  }
  if (score.examples && score.examples.length > 0) {
    parts.push(
      textElement(
        "h3",
        "why-subheading",
        `Listings closest to your ${isPrice ? "price" : "mileage"}`,
      ),
    );
    const list = document.createElement("ul");
    list.className = "why-examples";
    list.append(
      ...score.examples.map((example) => {
        const item = document.createElement("li");
        const name = [example.year, car.make, example.trim ?? car.model]
          .filter(Boolean)
          .join(" ");
        const place = [
          example.dealer,
          [example.city, example.state].filter(Boolean).join(", "),
        ]
          .filter(Boolean)
          .join(" · ");
        const link = document.createElement("a");
        link.href = example.url;
        link.target = "_blank";
        link.rel = "noopener noreferrer";
        link.textContent = "View listing ↗";
        link.setAttribute(
          "aria-label",
          `View the ${name} at ${example.dealer ?? "the dealer"}`,
        );
        item.append(
          textElement("strong", "", name),
          textElement(
            "span",
            "why-example-numbers",
            `${formatPrice(example.price)} · ${formatMileage(example.miles)}`,
          ),
          textElement("span", "why-example-place", place),
          link,
        );
        return item;
      }),
    );
    parts.push(list);
  }
  return parts;
}

/** What counted as similar: same model, these years, these miles, this body style. */
function similarList(
  car: Listing,
  similar: NonNullable<MarketScore["similar"]>,
  which: ScoredPriority,
): HTMLElement {
  const items = [
    `${car.make} ${car.model}`,
    `${similar.years[0]}–${similar.years[1]} model years`,
  ];
  if (similar.miles)
    items.push(
      `${similar.miles[0].toLocaleString("en-US")}–${similar.miles[1].toLocaleString("en-US")} miles`,
    );
  if (similar.body && isBodyType(similar.body))
    items.push(BODY_TYPE_NAMES[similar.body].many.toLowerCase());
  else items.push("any body style");
  items.push("used, for sale at dealers");
  const box = document.createElement("div");
  box.append(
    textElement(
      "h3",
      "why-subheading",
      `What counted as similar${which === "price" ? "" : " (any price)"}`,
    ),
  );
  const list = document.createElement("ul");
  list.className = "why-similar";
  list.append(...items.map((text) => textElement("li", "", text)));
  box.append(list);
  return box;
}

/** True when the scores have what "Why this score?" shows (scores saved before it don't). */
function hasScoreDetails(scores: MarketScores): boolean {
  return [scores.price, scores.mileage].every(
    (score) => score.score === null || score.beaten !== undefined,
  );
}

/** Cars already asked about this visit, so a car with no photo anywhere isn't asked again. */
const photoAsked = new Set<string>();

/**
 * Gives each shortlist car without a photo one from a real listing of the same make, model and
 * year, and saves it with the car so it's only looked up once.
 */
async function addMissingPhotos(): Promise<void> {
  if (!dealerData) return;
  for (const car of listings) {
    if (car.photoUrl || photoAsked.has(car.id)) continue;
    photoAsked.add(car.id);
    const photo = await fetchCarPhoto(car);
    if (photo === undefined) continue;
    // The car may have been removed or given a photo while waiting.
    if (!listings.some((saved) => saved.id === car.id && !saved.photoUrl))
      continue;
    listings = listings.map((saved) =>
      saved.id === car.id ? saved.with({ photoUrl: photo }) : saved,
    );
    saveListings(listings);
    renderListings();
  }
}

// ---------- Warranty tab ----------

const warrantyPanel =
  document.querySelector<HTMLDivElement>("#panel-warranty")!;
/** Miles a year the user drives, set once in any Warranty tab and used for every car. */
let yearlyMiles = loadYearlyMiles();

const shortMonth = (date: Date) =>
  date.toLocaleDateString("en-US", { month: "short", year: "numeric" });
const fullDay = (date: Date) =>
  date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });

/** The Warranty tab: end date and mileage limit for this car, and how long that lasts. */
function fillWarranty(listing: Listing): void {
  const saved = listing.warranty;
  const section = document.createElement("section");
  section.className = "loan warranty";
  section.append(
    textElement("h3", "loan-heading", "Warranty"),
    textElement(
      "p",
      "loan-note",
      `Coverage ends on a date or at a mileage, whichever comes first. This car has ${formatMileage(listing.mileage)}.`,
    ),
  );

  const form = document.createElement("form");
  form.className = "loan-form";
  form.noValidate = true;
  form.addEventListener("submit", (event) => event.preventDefault());
  const field = (id: string, label: string, control: HTMLInputElement) => {
    control.id = `${id}-${listing.id}`;
    const wrapper = document.createElement("div");
    wrapper.className = "loan-field";
    const text = document.createElement("label");
    text.htmlFor = control.id;
    text.textContent = label;
    const error = textElement("p", "error", "");
    error.setAttribute("aria-live", "polite");
    wrapper.append(text, control, error);
    form.append(wrapper);
    return error;
  };
  const endDate = document.createElement("input");
  endDate.type = "date";
  endDate.value = saved?.endDate ?? "";
  const endDateError = field("warranty-end", "Warranty ends on", endDate);
  const mileLimit = loanBox(
    saved ? saved.mileLimit.toLocaleString("en-US") : "",
    "60,000",
  );
  const mileLimitError = field("warranty-miles", "Mileage limit", mileLimit);
  const yearly = loanBox(yearlyMiles.toLocaleString("en-US"), "12,000");
  const yearlyError = field(
    "yearly-miles",
    "Miles you drive a year (for all cars)",
    yearly,
  );

  const result = document.createElement("div");
  result.className = "loan-result";
  result.setAttribute("aria-live", "polite");
  const clear = document.createElement("button");
  clear.type = "button";
  clear.className = "button-secondary";
  clear.textContent = "Clear warranty";
  clear.addEventListener("click", () => {
    const latest = detailsListing();
    if (latest) saveCarChange(latest.with({ warranty: undefined }));
    endDate.value = "";
    mileLimit.value = "";
    update(false);
  });

  /** Checks the boxes, saves what's valid, and shows how long coverage lasts. */
  const update = (showErrors: boolean) => {
    const miles = parseYearlyMiles(yearly.value);
    yearly.toggleAttribute("aria-invalid", miles === null);
    yearlyError.textContent =
      miles === null ? "Enter miles a year from 500 to 100,000." : "";
    if (miles !== null && miles !== yearlyMiles) {
      yearlyMiles = miles;
      if (!saveYearlyMiles(miles))
        yearlyError.textContent =
          "This browser won't keep this after a refresh.";
    }

    const latest = detailsListing() ?? listing;
    clear.hidden = latest.warranty === undefined;
    const blank = endDate.value === "" && mileLimit.value.trim() === "";
    const parsed = parseWarranty(endDate.value, mileLimit.value);
    const errors = "errors" in parsed ? parsed.errors : {};
    // Errors only once the user has typed something, so an empty tab isn't all red.
    endDateError.textContent =
      showErrors && !blank ? (errors.endDate ?? "") : "";
    mileLimitError.textContent =
      showErrors && !blank ? (errors.mileLimit ?? "") : "";
    endDate.toggleAttribute("aria-invalid", !!endDateError.textContent);
    mileLimit.toggleAttribute("aria-invalid", !!mileLimitError.textContent);

    if (!("warranty" in parsed) || miles === null) {
      result.replaceChildren(
        textElement(
          "p",
          "loan-totals",
          "Enter the warranty's end date and mileage limit to see how long it lasts.",
        ),
      );
      return;
    }
    const warranty = parsed.warranty;
    if (JSON.stringify(warranty) !== JSON.stringify(latest.warranty ?? null)) {
      saveCarChange(latest.with({ warranty }));
      clear.hidden = false;
    }
    result.replaceChildren(...warrantyLines(warranty, latest.mileage, miles));
  };
  form.addEventListener("input", () => update(true));
  form.addEventListener("change", () => update(true));

  section.append(form, result, clear);
  warrantyPanel.replaceChildren(section);
  update(false);
}

/** "About 2 years 1 month" and a sentence saying which limit ends coverage, or that it ended. */
function warrantyLines(
  warranty: Warranty,
  currentMiles: number,
  miles: number,
): HTMLElement[] {
  const outlook = warrantyOutlook(warranty, currentMiles, miles, new Date());
  const end = parseDay(warranty.endDate)!;
  const limit = `${warranty.mileLimit.toLocaleString("en-US")}-mile`;
  if (outlook.kind === "ended")
    return [
      textElement(
        "p",
        "far-verdict is-costing",
        outlook.because === "date"
          ? `This warranty already ended on ${fullDay(end)}.`
          : outlook.because === "miles"
            ? `This warranty already ended: the car has ${formatMileage(currentMiles)}, past the ${limit} limit.`
            : `This warranty already ended on ${fullDay(end)}, and the car is past the ${limit} limit too.`,
      ),
    ];
  const big = textElement(
    "p",
    "loan-monthly",
    `About ${describeMonths(outlook.monthsLeft)}`,
  );
  big.append(textElement("span", "", " of coverage left"));
  return [
    big,
    textElement(
      "p",
      "far-verdict is-saving",
      outlook.firstLimit === "miles"
        ? `The miles run out first: at ${miles.toLocaleString("en-US")} miles a year you'd pass ${warranty.mileLimit.toLocaleString("en-US")} miles around ${shortMonth(outlook.until)}, before the ${fullDay(end)} end date.`
        : `The date runs out first: coverage ends ${fullDay(end)}, when you'd have about ${(outlook.milesOnEndDate ?? 0).toLocaleString("en-US")} miles, under the ${limit} limit.`,
    ),
    textElement(
      "p",
      "loan-totals",
      `${outlook.milesLeft.toLocaleString("en-US")} miles left on the warranty.`,
    ),
  ];
}

// ---------- My drives (top bar) ----------

const drivesDialog =
  document.querySelector<HTMLDialogElement>("#drives-dialog")!;
const drivesCar = document.querySelector<HTMLSelectElement>("#drives-car")!;
const driveRows = document.querySelector<HTMLUListElement>("#drive-rows")!;
const driveEditor = document.querySelector<HTMLElement>("#drive-editor")!;
const editDrivesButton = document.querySelector<HTMLButtonElement>(
  "#edit-drives-button",
)!;
const driveAnswer = document.querySelector<HTMLDivElement>("#drive-answer")!;
/** The user's regular trips and charging days, shared by every car and kept between visits. */
let drives: Drive[] = loadDrives();
let chargeDays: number[] = loadChargeDays();
/** Each car's fueleconomy.gov versions once looked up, or null when there are none. */
const driveSpecs = new Map<string, CarSpecs[] | null>();
/** Whether Settings is open, so it stays open while the answer redraws. */
let driveSettingsOpen = false;
const SHORT_DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

/** Opens My drives on a saved car, the one picked last time if it's still saved. */
function openDrives(): void {
  if (listings.length === 0) {
    showToast("Save a car first, then see how your drives work out in it.");
    return;
  }
  const previous = drivesCar.value;
  drivesCar.replaceChildren(
    ...listings.map(
      (listing) =>
        new Option(
          `${listing.title} (${formatPrice(listing.price)})`,
          listing.id,
        ),
    ),
  );
  if (listings.some((listing) => listing.id === previous))
    drivesCar.value = previous;
  renderDriveRows();
  // With no drives yet, the list is the first thing to fill in.
  showDriveEditor(drives.length === 0);
  renderDriveAnswer();
  if (!drivesDialog.open) drivesDialog.showModal();
}

function showDriveEditor(open: boolean): void {
  driveEditor.hidden = !open;
  editDrivesButton.setAttribute("aria-expanded", String(open));
  editDrivesButton.textContent = open ? "Done" : "Edit drives";
}

/** Seven small toggle buttons, Monday to Sunday, pressed for the days picked. */
function dayPicker(
  picked: readonly number[],
  label: string,
  onChange: (days: number[]) => void,
): HTMLDivElement {
  const group = document.createElement("div");
  group.className = "day-picks";
  group.setAttribute("role", "group");
  group.setAttribute("aria-label", label);
  let days = [...picked];
  SHORT_DAYS.forEach((name, day) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "day-pick";
    button.textContent = name;
    button.setAttribute("aria-label", DAY_NAMES[day]);
    button.setAttribute("aria-pressed", String(days.includes(day)));
    button.addEventListener("click", () => {
      days = days.includes(day)
        ? days.filter((d) => d !== day)
        : [...days, day].sort((a, b) => a - b);
      button.setAttribute("aria-pressed", String(days.includes(day)));
      onChange(days);
    });
    group.append(button);
  });
  return group;
}

/** Saves the drives and redraws the total and answer, leaving the boxes being typed in alone. */
function changeDrives(next: Drive[]): void {
  drives = next;
  if (!saveDrives(drives))
    setText(
      "#drive-total",
      "This browser won't keep your drives after a refresh.",
    );
  else renderDriveTotal();
  renderDriveAnswer();
}

function renderDriveRows(): void {
  driveRows.replaceChildren(
    ...drives.map((drive) => {
      const update = (changes: Partial<Drive>) =>
        changeDrives(
          drives.map((d) => (d.id === drive.id ? { ...d, ...changes } : d)),
        );
      const row = document.createElement("li");
      row.className = "drive-row";
      const name = document.createElement("input");
      name.value = drive.name;
      name.maxLength = 40;
      name.placeholder = "Work";
      name.setAttribute("aria-label", "Where to");
      name.addEventListener("input", () => update({ name: name.value }));
      const miles = document.createElement("input");
      miles.inputMode = "decimal";
      miles.value = drive.milesEachWay ? String(drive.milesEachWay) : "";
      miles.placeholder = "15";
      miles.setAttribute(
        "aria-label",
        `Miles each way${drive.name ? ` to ${drive.name}` : ""}`,
      );
      miles.addEventListener("input", () => {
        const value =
          miles.value.trim() === "" ? 0 : parsePositive(miles.value, 1000);
        miles.toggleAttribute("aria-invalid", value === null);
        if (value !== null) update({ milesEachWay: value });
      });
      const remove = document.createElement("button");
      remove.type = "button";
      remove.className = "drive-remove";
      remove.textContent = "Remove";
      remove.setAttribute("aria-label", `Remove ${drive.name || "this drive"}`);
      remove.addEventListener("click", () => {
        changeDrives(drives.filter((d) => d.id !== drive.id));
        renderDriveRows();
      });
      const top = document.createElement("div");
      top.className = "drive-row-top";
      top.append(
        name,
        miles,
        textElement("span", "drive-miles-unit", "mi each way"),
        remove,
      );
      row.append(
        top,
        dayPicker(
          drive.days,
          `Days you drive${drive.name ? ` to ${drive.name}` : ""}`,
          (days) => update({ days }),
        ),
      );
      return row;
    }),
  );
  renderDriveTotal();
}

function renderDriveTotal(): void {
  const weekly = weeklyMiles(drives);
  setText(
    "#drive-total",
    drives.length === 0
      ? "No drives yet. Add the trips you make every week."
      : `${Math.round(weekly).toLocaleString("en-US")} miles a week · ${drives.length} ${drives.length === 1 ? "drive" : "drives"}`,
  );
}

/** The answer for the picked car only: fill-ups and gas money, or whether the week works. */
function renderDriveAnswer(): void {
  const listing = listings.find((l) => l.id === drivesCar.value);
  if (listing === undefined) {
    driveAnswer.replaceChildren();
    return;
  }
  const specs = driveSpecs.get(listing.id);
  if (specs === undefined) {
    driveAnswer.replaceChildren(
      textElement("p", "loan-totals", "Looking up this car's MPG…"),
    );
    void specsRequest(listing, listing.specsId)
      .then(
        (found) => found,
        (): CarSpecs[] => [],
      )
      .then((found) => {
        driveSpecs.set(listing.id, found.length > 0 ? found : null);
        if (drivesDialog.open && drivesCar.value === listing.id)
          renderDriveAnswer();
      });
    return;
  }
  const gasVersions = specs?.filter((version) => !version.isElectric) ?? [];
  const electric = specs !== null && gasVersions.length === 0;
  const parts = electric
    ? electricAnswer(listing, specs!)
    : gasAnswer(listing, gasVersions);
  driveAnswer.replaceChildren(...parts);
}

/** A box for a number saved with the car, like the tank size, with its label. */
function carAmountBox(
  listing: Listing,
  label: string,
  saved: number | undefined,
  placeholder: string,
  max: number,
  save: (latest: Listing, value: number | undefined) => Listing,
): HTMLDivElement {
  const box = document.createElement("input");
  box.id = `drive-setting-${listing.id}`;
  box.inputMode = "decimal";
  box.value = saved === undefined ? "" : String(saved);
  box.placeholder = placeholder;
  box.addEventListener("change", () => {
    const value =
      box.value.trim() === "" ? undefined : parsePositive(box.value, max);
    box.toggleAttribute("aria-invalid", value === null);
    if (value === null) return;
    const latest = listings.find((l) => l.id === listing.id) ?? listing;
    saveCarChange(save(latest, value));
    renderDriveAnswer();
  });
  const text = document.createElement("label");
  text.htmlFor = box.id;
  text.textContent = label;
  const wrapper = document.createElement("div");
  wrapper.className = "loan-field drive-car-box";
  wrapper.append(text, box);
  return wrapper;
}

/** "Settings", closed until opened, holding a box and a note about where the numbers come from. */
function driveSettings(box: HTMLElement, note: string): HTMLDetailsElement {
  const settings = document.createElement("details");
  settings.className = "drive-settings";
  settings.open = driveSettingsOpen;
  settings.addEventListener("toggle", () => {
    driveSettingsOpen = settings.open;
  });
  settings.append(
    textElement("summary", "", "Settings"),
    box,
    textElement("p", "loan-totals", note),
  );
  return settings;
}

function gasAnswer(listing: Listing, gasVersions: CarSpecs[]): HTMLElement[] {
  if (gasVersions.length === 0)
    return [
      textElement(
        "p",
        "loan-totals",
        "fueleconomy.gov has no MPG for this car, so CarPick can't work out fill-ups.",
      ),
    ];
  const typical = listing.bodyType
    ? TYPICAL_TANK_GALLONS[listing.bodyType]
    : DEFAULT_TANK_GALLONS;
  const tank = listing.tankGallons ?? typical;
  // Without a picked version, the thirstiest one, so fill-ups aren't underestimated.
  const mpg = Math.min(...gasVersions.map((version) => version.combinedMpg));
  const settings = driveSettings(
    carAmountBox(
      listing,
      "Tank (gallons)",
      listing.tankGallons,
      `${typical} (typical${listing.bodyType ? ` ${BODY_TYPE_NAMES[listing.bodyType].one.toLowerCase()}` : ""})`,
      100,
      (latest, value) => latest.with({ tankGallons: value }),
    ),
    `${mpg} mpg combined${listing.specsId === undefined && gasVersions.length > 1 ? " (lowest version)" : ""} · about ${Math.round(tank * mpg * 0.875)} miles a tank, refilling with ⅛ left · gas at $${DEFAULT_GAS_PRICE.toFixed(2)} a gallon${listing.tankGallons === undefined ? ". The tank size is a typical guess; type the real one from the spec sheet." : ""}`,
  );
  const fill = fillUps(weeklyMiles(drives), mpg, tank, DEFAULT_GAS_PRICE);
  if (fill === null)
    return [
      textElement(
        "p",
        "loan-totals",
        "Add a drive to see how often you'd fill up.",
      ),
      settings,
    ];
  const big = textElement(
    "p",
    "loan-monthly",
    `Fill up ${describeEvery(fill.everyDays)}`,
  );
  return [
    big,
    textElement(
      "p",
      "drive-answer",
      `About ${formatPrice(fill.gasPerWeek)} a week in gas`,
    ),
    textElement(
      "p",
      "loan-totals",
      `That's ${describePerMonth(fill.perMonth)}.`,
    ),
    settings,
  ];
}

function electricAnswer(listing: Listing, specs: CarSpecs[]): HTMLElement[] {
  const ranges = specs
    .map((version) => version.electricRange)
    .filter((range): range is number => range !== undefined && range > 0);
  const epaRange = ranges.length > 0 ? Math.min(...ranges) : undefined;
  const range = listing.rangeMiles ?? epaRange;
  const settings = driveSettings(
    carAmountBox(
      listing,
      "Range (miles)",
      listing.rangeMiles,
      epaRange ? `${epaRange} (EPA)` : "250",
      1000,
      (latest, value) => latest.with({ rangeMiles: value }),
    ),
    range === undefined
      ? "fueleconomy.gov has no range for this car. Type it from the spec sheet."
      : `${range} miles of range${listing.rangeMiles === undefined ? " (EPA, lowest version)" : " (yours)"}. The car charges back to full overnight on your charging days.`,
  );
  const charging = document.createElement("div");
  charging.className = "drive-charging";
  charging.append(
    textElement("strong", "", "Days you can charge"),
    dayPicker(chargeDays, "Days you can charge", (days) => {
      chargeDays = days;
      saveChargeDays(chargeDays);
      // Only the answer changes; the day buttons already show the new picks.
      driveAnswer
        .querySelector(".drive-verdict")
        ?.replaceWith(electricVerdict(range));
    }),
  );
  return [electricVerdict(range), charging, settings];
}

/** Whether the range gets through the week, and the day it runs short if not. */
function electricVerdict(range: number | undefined): HTMLElement {
  if (range === undefined)
    return textElement(
      "p",
      "loan-totals drive-verdict",
      "Type this car's range under Settings to check your week.",
    );
  if (weeklyMiles(drives) === 0)
    return textElement(
      "p",
      "loan-totals drive-verdict",
      "Add a drive to check your week.",
    );
  const week = electricWeek(milesByDay(drives), chargeDays, range);
  return week.enough
    ? textElement(
        "p",
        "far-verdict is-saving drive-verdict",
        `You'd get through the week. The lowest it gets is about ${week.lowestMiles} miles left, ${DAY_NAMES[week.lowestDay]} night.`,
      )
    : textElement(
        "p",
        "far-verdict is-costing drive-verdict",
        `You'd run short on ${DAY_NAMES[week.runsOutOn!]}, about ${week.shortBy} miles short. Add a charging day before then.`,
      );
}

drivesCar.addEventListener("change", renderDriveAnswer);
// The button opens the list when it's hidden and closes it when it's showing.
editDrivesButton.addEventListener("click", () =>
  showDriveEditor(editDrivesButton.getAttribute("aria-expanded") !== "true"),
);
document.querySelector("#add-drive-button")!.addEventListener("click", () => {
  changeDrives([
    ...drives,
    {
      id: `drive-${Date.now().toString(36)}`,
      name: "",
      milesEachWay: 0,
      days: [0, 1, 2, 3, 4],
    },
  ]);
  renderDriveRows();
  driveRows.querySelector<HTMLInputElement>("li:last-child input")?.focus();
});
document
  .querySelector<HTMLButtonElement>("#nav-drives-button")!
  .addEventListener("click", openDrives);
document
  .querySelector<HTMLButtonElement>("#close-drives-button")!
  .addEventListener("click", () => drivesDialog.close());
drivesDialog.addEventListener("click", (event) => {
  if (event.target === drivesDialog) drivesDialog.close();
});

// ---------- What if I sell it early? (top bar) ----------

const sellDialog = document.querySelector<HTMLDialogElement>("#sell-dialog")!;
const sellCar = document.querySelector<HTMLSelectElement>("#sell-car")!;
const sellYears = document.querySelector<HTMLSelectElement>("#sell-years")!;
const sellPrice = document.querySelector<HTMLInputElement>("#sell-price")!;
const sellResult = document.querySelector<HTMLDivElement>("#sell-result")!;

/** Opens "What if I sell it early?" on a saved car, the first one unless one is given. */
function openSellEarly(id?: string): void {
  if (listings.length === 0) {
    showToast("Save a car first, then see what selling it early would mean.");
    return;
  }
  sellCar.replaceChildren(
    ...listings.map(
      (listing) =>
        new Option(
          `${listing.title} (${formatPrice(listing.price)})`,
          listing.id,
        ),
    ),
  );
  if (id && listings.some((listing) => listing.id === id)) sellCar.value = id;
  showSellCar();
  if (!sellDialog.open) sellDialog.showModal();
}

function sellListing(): Listing | undefined {
  return listings.find((listing) => listing.id === sellCar.value);
}

/** Fills the window with the picked car's loan and its own resale numbers. */
function showSellCar(): void {
  const listing = sellListing();
  if (listing === undefined) return;
  const plan = loanPlanFor(listing);
  const loan = calculateLoan(plan);
  // One choice per year of the loan, so a 72-month loan offers up to 6 years.
  const choices = Math.max(1, Math.ceil(Number(plan.months) / 12) || 5);
  sellYears.replaceChildren(
    ...Array.from({ length: choices }, (_, i) => {
      const n = String(i + 1);
      return new Option(`${n} ${n === "1" ? "year" : "years"}`, n);
    }),
  );
  sellYears.value =
    Number(plan.sellYears) <= choices ? plan.sellYears : String(choices);
  sellPrice.value = plan.salePrice;
  setText(
    "#sell-loan",
    loan.ok
      ? `${formatPrice(loan.result.borrowed)} borrowed · ${loan.result.months} months at ${loan.result.aprPercent}% · ${formatCents(loan.result.monthly)} a month${listing.loanPlan ? "" : ". These are CarPick's starting numbers; you haven't entered this car's loan yet."}`
      : "This car's loan has a mistake in it. Fix it in Costs.",
  );
  showSellAnswer();
}

/** Saves what was typed for the picked car and shows what selling then would leave. */
function showSellAnswer(): void {
  const listing = sellListing();
  if (listing === undefined) return;
  saveLoanPlan(listing.id, {
    sellYears: sellYears.value,
    salePrice: sellPrice.value,
  });
  const loan = calculateLoan(loanPlanFor(listing));
  if (!loan.ok) {
    sellResult.replaceChildren();
    return;
  }
  const cleaned = sellPrice.value.replace(/[$,\s]/g, "");
  if (cleaned === "") {
    sellPrice.removeAttribute("aria-invalid");
    sellResult.replaceChildren(
      textElement(
        "p",
        "loan-totals",
        "Type what you think the car will sell for then.",
      ),
    );
    return;
  }
  const salePrice = Number(cleaned);
  const valid = /^\d+(\.\d{1,2})?$/.test(cleaned) && salePrice <= 10_000_000;
  sellPrice.toggleAttribute("aria-invalid", !valid);
  if (!valid) {
    sellResult.replaceChildren(
      textElement("p", "error", "Enter a price in dollars, like 12,000."),
    );
    return;
  }
  const sale = sellEarly(loan.result, Number(sellYears.value) * 12, salePrice);
  const when = `After ${sellYears.value} ${sellYears.value === "1" ? "year" : "years"}`;
  sellResult.replaceChildren(
    textElement(
      "p",
      "loan-totals",
      `${when}: ${formatPrice(sale.loanLeft)} left on the loan${sale.paymentsMade === loan.result.months ? " (it's paid off)" : ""} · ${formatPrice(sale.paidSoFar)} paid so far (${loan.result.downPayment > 0 ? "down payment and " : ""}${sale.paymentsMade} payments)`,
    ),
    sale.leftOver >= 0
      ? textElement(
          "p",
          "far-verdict is-saving",
          `You'd keep about ${formatPrice(sale.leftOver)} after paying off the loan.`,
        )
      : textElement(
          "p",
          "far-verdict is-costing",
          `You'd pay about ${formatPrice(-sale.leftOver)} out of pocket to pay off the loan.`,
        ),
  );
}

sellCar.addEventListener("change", showSellCar);
sellYears.addEventListener("change", showSellAnswer);
sellPrice.addEventListener("input", showSellAnswer);
document
  .querySelector<HTMLFormElement>("#sell-form")!
  .addEventListener("submit", (event) => event.preventDefault());
document
  .querySelector<HTMLButtonElement>("#sell-edit-loan")!
  .addEventListener("click", () => {
    const listing = sellListing();
    sellDialog.close();
    if (listing) openDetails(listing, "costs");
  });
document
  .querySelector<HTMLButtonElement>("#nav-sell-button")!
  .addEventListener("click", () => openSellEarly());
document
  .querySelector<HTMLButtonElement>("#close-sell-button")!
  .addEventListener("click", () => sellDialog.close());
sellDialog.addEventListener("click", (event) => {
  if (event.target === sellDialog) sellDialog.close();
});

function loanBox(value: string, placeholder: string): HTMLInputElement {
  const box = document.createElement("input");
  box.inputMode = "decimal";
  box.autocomplete = "off";
  box.placeholder = placeholder;
  box.value = value;
  return box;
}

/** "$237.61": dollars and cents, for a monthly payment. */
function formatCents(amount: number): string {
  return amount.toLocaleString("en-US", { style: "currency", currency: "USD" });
}

// ---------- "Is the upgrade worth it?" in Compare ----------

const upgradePanel = document.querySelector<HTMLElement>("#upgrade")!;
const upgradePick = document.querySelector<HTMLDivElement>("#upgrade-pick")!;
const upgradeSelects = [
  document.querySelector<HTMLSelectElement>("#upgrade-a")!,
  document.querySelector<HTMLSelectElement>("#upgrade-b")!,
];
/** The two compared cars being weighed, by id, when 3 are compared. */
let upgradePair: [string, string] | null = null;

/**
 * Weighs two of the compared cars: what the pricier one gets you for the extra money, and
 * anything worse. With 3 cars, two dropdowns choose the pair (the two cheapest at first).
 */
function renderUpgrade(): void {
  const byPrice = [...comparedListings].sort((a, b) => a.price - b.price);
  upgradePanel.hidden = byPrice.length < 2;
  if (byPrice.length < 2) return;

  const ids = byPrice.map((listing) => listing.id);
  if (
    upgradePair === null ||
    !ids.includes(upgradePair[0]) ||
    !ids.includes(upgradePair[1]) ||
    upgradePair[0] === upgradePair[1]
  )
    upgradePair = [ids[0], ids[1]];
  upgradePick.hidden = byPrice.length < 3;
  upgradeSelects.forEach((select, i) => {
    select.replaceChildren(
      ...byPrice.map(
        (listing) =>
          new Option(
            `${listing.title} (${formatPrice(listing.price)})`,
            listing.id,
          ),
      ),
    );
    select.value = upgradePair![i];
  });

  const [a, b] = upgradePair.map((id) =>
    byPrice.find((listing) => listing.id === id)!,
  );
  const known = (listing: Listing) => {
    const specs = specsLookupFor(listing, listing.specsId);
    const safety = safetyLookupFor(listing);
    return {
      listing,
      specs:
        specs.status === "done" && specs.specs.length > 0 ? specs.specs : null,
      safety: safety.status === "done" ? safety.facts : null,
      loading: specs.status === "loading" || safety.status === "loading",
    };
  };
  const carA = known(a);
  const carB = known(b);
  const upgrade = upgradeComparison(carA, carB);

  setText(
    "#upgrade-gap",
    upgrade.priceGap > 0
      ? `You pay ${formatPrice(upgrade.priceGap)} more`
      : "Same price",
  );
  setText(
    "#upgrade-cars",
    upgrade.priceGap > 0
      ? `for the ${upgrade.pricier.title} instead of the ${upgrade.cheaper.title}`
      : `${upgrade.pricier.title} and ${upgrade.cheaper.title}`,
  );

  // The main facts first: a tile each for the change in year and in mileage.
  const keyTile = (
    change: number,
    big: string,
    better: string,
    worse: string,
    same: string,
  ) => {
    const tile = document.createElement("li");
    tile.className = `upgrade-tile ${change > 0 ? "is-better" : change < 0 ? "is-worse" : "is-same"}`;
    if (change === 0) tile.append(textElement("strong", "", same));
    else
      tile.append(
        textElement("strong", "", big),
        textElement("span", "", change > 0 ? better : worse),
      );
    return tile;
  };
  const years = Math.abs(upgrade.yearsNewer);
  document
    .querySelector("#upgrade-key")!
    .replaceChildren(
      keyTile(
        upgrade.yearsNewer,
        `${years} ${years === 1 ? "year" : "years"}`,
        "newer",
        "older",
        "Same year",
      ),
      keyTile(
        upgrade.fewerMiles,
        Math.abs(upgrade.fewerMiles).toLocaleString("en-US"),
        "fewer miles",
        "more miles",
        "Same mileage",
      ),
    );

  // Then fuel and safety, grouped. Two groups, each always answered, so "no trade-offs" is said rather than left out.
  for (const better of [true, false]) {
    const cards: HTMLElement[] = upgrade.items
      .filter((item) => item.better === better)
      .map((item) => {
        const card = document.createElement("li");
        card.className = `upgrade-item ${better ? "is-better" : "is-worse"}`;
        const mark = textElement("span", "upgrade-mark", better ? "✓" : "✗");
        mark.setAttribute("aria-hidden", "true");
        card.append(mark, textElement("strong", "", item.label));
        if (item.detail)
          card.append(textElement("span", "upgrade-detail", item.detail));
        return card;
      });
    if (cards.length === 0)
      cards.push(
        textElement(
          "li",
          "upgrade-none",
          better ? "Nothing improves" : "No trade-offs",
        ),
      );
    document
      .querySelector(better ? "#upgrade-better" : "#upgrade-worse")!
      .replaceChildren(...cards);
  }

  setText("#upgrade-rates", upgrade.rates.join(" · "));
  const loading = carA.loading || carB.loading;
  const noMore = upgrade.items.length === 0;
  document.querySelector<HTMLElement>("#upgrade-groups")!.hidden = noMore;
  setText(
    "#upgrade-more-note",
    loading
      ? "Checking fuel and safety data…"
      : noMore
        ? "No differences in MPG, safety stars or recalls that CarPick can confirm."
        : "",
  );
}

upgradeSelects.forEach((select, i) =>
  select.addEventListener("change", () => {
    const pair: [string, string] = [...upgradePair!];
    pair[i] = select.value;
    // Weighing a car against itself says nothing, so swap the other one in.
    if (pair[0] === pair[1]) pair[1 - i] = upgradePair![i];
    upgradePair = pair;
    renderUpgrade();
  }),
);

// ---------- Details window: Specs, Costs, Test drive, Checklist ----------

const detailsDialog =
  document.querySelector<HTMLDialogElement>("#details-dialog")!;
const specsPanel = document.querySelector<HTMLDivElement>("#specs-holder")!;
const costsPanel = document.querySelector<HTMLDivElement>("#panel-costs")!;
const detailsTabs = [
  ...document.querySelectorAll<HTMLButtonElement>(".details-tab"),
];
const notesForm = document.querySelector<HTMLFormElement>("#notes-form")!;
const notesStatus =
  document.querySelector<HTMLParagraphElement>("#notes-status")!;
const checklistList =
  document.querySelector<HTMLUListElement>("#checklist-items")!;
const checklistInput =
  document.querySelector<HTMLInputElement>("#checklist-new")!;
const NOTE_BOXES = ["drove", "comfort", "visibility", "concerns"] as const;
type DetailsTab =
  | "specs"
  | "chart"
  | "garage"
  | "costs"
  | "warranty"
  | "quote"
  | "inspection"
  | "drive"
  | "checklist";
/** The car whose Details window is open, by id, so it always reads the latest saved copy. */
let detailsId: string | null = null;

function detailsListing(): Listing | undefined {
  return listings.find((listing) => listing.id === detailsId);
}

/**
 * The card's small status row: the test drive decision, if any, and how much of the
 * in-person checklist is done. Each opens the Details window on its own tab.
 */
function cardStatus(listing: Listing, warningsOnly = false): HTMLDivElement {
  const row = document.createElement("div");
  row.className = "card-status";
  const decision = listing.testDrive?.decision;
  if (decision) {
    const pill = statusChip(
      `decision-pill decision-${decision}`,
      DECISION_NAMES[decision],
      `Test drive notes for the ${listing.title}: ${DECISION_NAMES[decision]}`,
    );
    pill.addEventListener("click", () => openDetails(listing, "drive"));
    row.append(pill);
  }
  const items = checklistOrDefault(listing.checklist);
  const done = items.filter((item) => item.checked).length;
  const chip = statusChip(
    `status-chip${done === items.length && done > 0 ? " is-done" : ""}`,
    `Checklist ${done}/${items.length}`,
    `In-person checklist for the ${listing.title}: ${progressText(items)}`,
  );
  chip.addEventListener("click", () => openDetails(listing, "checklist"));
  row.append(chip);
  if (mustHaves.length > 0) {
    const status = mustHaveStatus(mustHaves, listing.features);
    const mustChip = statusChip(
      `status-chip${status.ask.length > 0 ? " is-ask" : status.has.length === mustHaves.length ? " is-done" : ""}`,
      `Must-haves ${status.has.length}/${mustHaves.length}`,
      `Must-have features for the ${listing.title}: ${mustHaveSummary(status)}${status.ask.length > 0 ? `, ${status.ask.length} to ask the dealer about` : ""}`,
    );
    mustChip.addEventListener("click", () => openDetails(listing, "checklist"));
    row.append(mustChip);
    const verdict = dealbreakerVerdict(status);
    if (verdict !== "ok") {
      const dealbreakers = (
        verdict === "missing" ? status.missing : status.ask
      ).filter((feature) => feature.dealbreaker);
      const dealChip = statusChip(
        `status-chip ${verdict === "missing" ? "is-no" : "is-ask"}`,
        verdict === "missing" ? "✗ Missing dealbreaker" : "⚠ Check dealbreaker",
        `${verdict === "missing" ? "Missing" : "Ask the dealer about"} for the ${listing.title}: ${dealbreakers.map((feature) => feature.label).join(", ")}`,
      );
      dealChip.addEventListener("click", () =>
        openDetails(listing, "checklist"),
      );
      dealChip.dataset.warning = "";
      row.append(dealChip);
    }
  }
  if (garage && listing.size) {
    const fit = garageFit(garage, listing.size);
    const garageChip = statusChip(
      `status-chip${fit.verdict === "fits" ? " is-done" : fit.verdict === "tight" ? " is-ask" : " is-no"}`,
      `Garage ${fit.verdict === "fits" ? "✓" : fit.verdict === "tight" ? "⚠ tight" : "✗"}`,
      `Garage fit for the ${listing.title}: ${fit.lengthText}. ${fit.doorText}`,
    );
    garageChip.addEventListener("click", () => openDetails(listing, "garage"));
    if (fit.verdict !== "fits") garageChip.dataset.warning = "";
    row.append(garageChip);
  }
  const service = nearestConfirmed(listing.shops, serviceHome);
  if (service) {
    const serviceChip = statusChip(
      "status-chip is-done",
      service.miles === null
        ? "Service ✓"
        : `Service ${Math.round(service.miles)} mi`,
      `Closest shop that can service the ${listing.title}: ${service.shop.name}${service.miles === null ? "" : `, about ${Math.round(service.miles)} miles away`}`,
    );
    serviceChip.addEventListener("click", () => openService(listing.id));
    row.append(serviceChip);
  }
  if (listing.quote) {
    const outTheDoor = quoteTotals(listing.quote).outTheDoor;
    const quoteChip = statusChip(
      "status-chip",
      `Quote ${formatPrice(Math.round(outTheDoor))}`,
      `Dealer quote for the ${listing.title}: ${formatPrice(Math.round(outTheDoor))} out the door`,
    );
    quoteChip.addEventListener("click", () => openDetails(listing, "quote"));
    row.append(quoteChip);
  }
  if (warningsOnly)
    for (const chip of [...row.children])
      if (!(chip as HTMLElement).hasAttribute("data-warning")) chip.remove();
  return row;
}

function statusChip(
  className: string,
  text: string,
  label: string,
): HTMLButtonElement {
  const chip = document.createElement("button");
  chip.type = "button";
  chip.className = className;
  chip.textContent = text;
  chip.setAttribute("aria-label", label);
  return chip;
}

function detailsButton(listing: Listing): HTMLButtonElement {
  const button = document.createElement("button");
  button.type = "button";
  button.className = "details-button";
  button.textContent = "Details";
  button.setAttribute(
    "aria-label",
    `Details for the ${listing.title}: specs, costs, test drive and checklist`,
  );
  button.addEventListener("click", () => openDetails(listing, "specs"));
  return button;
}

/**
 * The top of Details → Specs: the deal rating and how its points add up, how the price
 * compares with similar cars nearby, what stands out, and every progress chip.
 */
function fillScore(listing: Listing): void {
  specsPanel.querySelector(":scope > .score-view")?.remove();
  const view = document.createElement("section");
  view.className = "score-view";
  view.setAttribute("aria-label", "Deal score");
  // The car's picture moved here from the card, which keeps cards small.
  const photo = listing.photoUrl ?? modelPhotoUrl(listing.make, listing.model);
  if (photo) {
    const image = document.createElement("img");
    image.className = "score-photo";
    image.alt = listing.title;
    image.loading = "lazy";
    // Many photo hosts refuse requests that say which site is asking.
    image.referrerPolicy = "no-referrer";
    image.addEventListener("error", () => image.remove());
    image.src = photo;
    view.append(image);
  }
  const deal = dealRatings(listings, weights)?.get(listing.id);
  view.append(dealRow(deal));
  if (deal) view.append(scoreBreakdown(deal));
  const local = localComparison(listing, listings);
  if (local) view.append(localDealLine(listing, local));
  const badges = badgesFor(listings, new Date().getFullYear()).get(listing.id);
  if (badges && badges.length > 0) {
    const highlights = document.createElement("ul");
    highlights.className = "tile-highlights";
    for (const badge of badges) {
      const item = textElement(
        "li",
        `highlight highlight-${badge.kind}`,
        badge.label,
      );
      if (badge.detail) item.title = badge.detail;
      highlights.append(item);
    }
    view.append(highlights);
  }
  const progress = cardStatus(listing);
  // Its chips open other tabs, which is handy here too.
  view.append(progress);
  specsPanel.prepend(view);
}

/** Opens the Details window for a car on one of its tabs. */
function openDetails(listing: Listing, tab: DetailsTab): void {
  detailsId = listing.id;
  setText("#details-heading", listing.title);
  fillSpecs(specsPanel, listing);
  fillScore(listing);
  fillPriceChart(listing);
  fillGarage(listing);
  costsPanel.replaceChildren(
    paymentCalculator(listing),
    gettingHomeSection(listing),
  );
  fillWarranty(listing);
  fillNotes(listing);
  fillQuote(listing);
  fillInspection(listing);
  renderChecklist();
  showDetailsTab(tab);
  if (!detailsDialog.open) detailsDialog.showModal();
}

function showDetailsTab(tab: DetailsTab): void {
  for (const button of detailsTabs) {
    const selected = button.dataset.tab === tab;
    button.setAttribute("aria-selected", String(selected));
    button.tabIndex = selected ? 0 : -1;
    document.getElementById(`panel-${button.dataset.tab}`)!.hidden = !selected;
  }
  if (tab === "chart") void loadPriceChart();
}

// ----- Price vs miles tab -----

const priceChartHolder = document.querySelector<HTMLDivElement>(
  "#price-chart-holder",
)!;
/** Each car's similar listings this visit, by what they were asked for, so each is asked once. */
const priceChartAsked = new Map<
  string,
  Promise<PriceMiles | { error: string }>
>();
const SVG = "http://www.w3.org/2000/svg";

function priceChartKey(listing: Listing): string {
  return `${listing.id}|${JSON.stringify(marketBasis(listing))}`;
}

/** Empties the chart for a newly opened car; it's drawn when its tab is shown. */
function fillPriceChart(listing: Listing): void {
  priceChartHolder.replaceChildren();
  setText(
    "#price-chart-about",
    `Similar ${listing.make} ${listing.model} listings at dealers near this car. Click a dot to open that dealer's listing.`,
  );
  setText("#price-chart-status", "");
}

/** Looks up the open car's similar listings (once per visit) and draws them. */
async function loadPriceChart(): Promise<void> {
  const listing = detailsListing();
  if (!listing || priceChartHolder.childElementCount > 0) return;
  if (!dealerData) {
    setText("#price-chart-status", extrasMissing);
    return;
  }
  const key = priceChartKey(listing);
  let asked = priceChartAsked.get(key);
  if (!asked) {
    asked = fetchPriceMiles(listing);
    priceChartAsked.set(key, asked);
  }
  setText("#price-chart-status", "Looking up similar dealer listings…");
  const result = await asked;
  // The window may have moved on to another car, or closed, while waiting.
  const current = detailsListing();
  if (!current || priceChartKey(current) !== key) return;
  if ("error" in result) {
    // Forget the failure, so the next look asks again in case the server is back.
    priceChartAsked.delete(key);
    setText("#price-chart-status", result.error);
    return;
  }
  const zip = marketBasis(current).zip;
  const where =
    result.radius === null
      ? "anywhere in the US"
      : `within ${result.radius} miles of ${zip}`;
  setText(
    "#price-chart-about",
    `${result.points.length} used ${result.years[0]}–${result.years[1]} ${current.make} ${current.model} listings ${where}, by their asking price. Click a dot to open that dealer's listing.`,
  );
  if (result.points.length === 0) {
    setText(
      "#price-chart-status",
      `No similar listings found ${where}. Try again later, or check the make, model and year in Edit.`,
    );
    return;
  }
  setText("#price-chart-status", "");
  drawPriceChart(current, result.points);
}

function svgElement(
  tag: string,
  attributes: Record<string, string | number>,
): SVGElement {
  const element = document.createElementNS(SVG, tag);
  for (const [name, value] of Object.entries(attributes))
    element.setAttribute(name, String(value));
  return element;
}

/** What a dot says when pointed at or tabbed to. */
function chartPointLabel(point: ChartPoint): string {
  const name = [point.year, point.trim].filter(Boolean).join(" ");
  const place = [
    point.dealer,
    [point.city, point.state].filter(Boolean).join(", "),
  ]
    .filter(Boolean)
    .join(", ");
  return `${name}: ${formatPrice(point.price)}, ${formatMileage(point.miles)}${place ? ` at ${place}` : ""}`;
}

/** Draws the chart: miles along the bottom, price up the side, this car in orange. */
function drawPriceChart(listing: Listing, points: readonly ChartPoint[]): void {
  const car = { price: listing.price, miles: listing.mileage };
  const layout = chartLayout(car, points);
  const { plot } = layout;
  const svg = svgElement("svg", {
    viewBox: `0 0 ${layout.width} ${layout.height}`,
    class: "price-chart-svg",
    role: "group",
    "aria-label": `Price vs miles: your car and ${points.length} similar listings`,
  });
  const grid = svgElement("g", {
    class: "price-chart-grid",
    "aria-hidden": "true",
  });
  for (const tick of layout.yTicks) {
    grid.append(
      svgElement("line", {
        x1: plot.left,
        x2: plot.right,
        y1: tick.at,
        y2: tick.at,
      }),
    );
    const label = svgElement("text", {
      x: plot.left - 8,
      y: tick.at,
      "text-anchor": "end",
      "dominant-baseline": "middle",
    });
    label.textContent = `$${shortNumber(tick.value)}`;
    grid.append(label);
  }
  for (const tick of layout.xTicks) {
    const label = svgElement("text", {
      x: tick.at,
      y: plot.bottom + 18,
      "text-anchor": "middle",
    });
    label.textContent = shortNumber(tick.value);
    grid.append(label);
  }
  grid.append(
    svgElement("line", {
      class: "price-chart-axis",
      x1: plot.left,
      x2: plot.right,
      y1: plot.bottom,
      y2: plot.bottom,
    }),
  );
  const middle = (plot.top + plot.bottom) / 2;
  const xTitle = svgElement("text", {
    x: (plot.left + plot.right) / 2,
    y: layout.height - 4,
    "text-anchor": "middle",
    class: "price-chart-title",
  });
  xTitle.textContent = "Miles";
  const yTitle = svgElement("text", {
    x: 12,
    y: middle,
    "text-anchor": "middle",
    transform: `rotate(-90 12 ${middle})`,
    class: "price-chart-title",
  });
  yTitle.textContent = "Price";
  grid.append(xTitle, yTitle);
  svg.append(grid);

  const tip = document.createElement("p");
  tip.className = "price-chart-tip";
  tip.hidden = true;
  const showTip = (text: string, x: number, y: number) => {
    const scale = svg.getBoundingClientRect().width / layout.width || 1;
    tip.textContent = text;
    tip.hidden = false;
    tip.style.left = `${x * scale}px`;
    tip.style.top = `${y * scale}px`;
    tip.classList.toggle("price-chart-tip-left", x > layout.width * 0.6);
  };
  const hideTip = () => {
    tip.hidden = true;
  };
  const withTip = (element: SVGElement, text: string, x: number, y: number) => {
    element.addEventListener("pointerenter", () => showTip(text, x, y));
    element.addEventListener("focus", () => showTip(text, x, y));
    element.addEventListener("pointerleave", hideTip);
    element.addEventListener("blur", hideTip);
  };

  // Grey first, then green, then this car, so the ones that matter sit on top.
  const ordered = [...layout.dots].sort(
    (a, b) => Number(a.better) - Number(b.better),
  );
  for (const dot of ordered) {
    const label = chartPointLabel(dot.point);
    const better = dot.better
      ? "Costs less and has fewer miles than yours. "
      : "";
    const holder = dot.point.url
      ? svgElement("a", {
          href: dot.point.url,
          target: "_blank",
          rel: "noopener noreferrer",
          "aria-label": `${label}. ${better}Opens the dealer's listing.`,
        })
      : svgElement("g", {
          tabindex: 0,
          role: "img",
          "aria-label": `${label}. ${better}No dealer link.`,
        });
    holder.setAttribute(
      "class",
      `price-chart-dot${dot.better ? " price-chart-better" : ""}`,
    );
    holder.append(svgElement("circle", { cx: dot.x, cy: dot.y, r: 6 }));
    withTip(
      holder,
      `${label}${dot.point.url ? " · click to open" : ""}`,
      dot.x,
      dot.y,
    );
    svg.append(holder);
  }
  const mineLabel = `Your car: ${formatPrice(car.price)}, ${formatMileage(car.miles)}`;
  const mine = svgElement("g", {
    class: "price-chart-mine",
    tabindex: 0,
    role: "img",
    "aria-label": mineLabel,
  });
  mine.append(
    svgElement("circle", { cx: layout.mine.x, cy: layout.mine.y, r: 10 }),
  );
  const mineText = svgElement("text", {
    x: layout.mine.x,
    y: Math.max(layout.mine.y - 16, 12),
    "text-anchor": "middle",
  });
  mineText.textContent = "Your car";
  mine.append(mineText);
  withTip(mine, mineLabel, layout.mine.x, layout.mine.y);
  svg.append(mine);

  const legend = document.createElement("ul");
  legend.className = "price-chart-legend";
  for (const [className, text] of [
    ["legend-mine", "Your car"],
    ["legend-better", "Costs less and has fewer miles"],
    ["legend-other", "Other listings"],
  ] as const) {
    const item = textElement("li", "", text);
    item.prepend(textElement("span", `legend-dot ${className}`, ""));
    legend.append(item);
  }
  const summary = textElement(
    "p",
    "price-chart-summary",
    layout.betterCount === 0
      ? `None of these ${points.length} listings cost less and have fewer miles than yours.`
      : `${layout.betterCount} of ${points.length} listings cost less and have fewer miles than yours (green).`,
  );
  const frame = document.createElement("div");
  frame.className = "price-chart-frame";
  frame.append(svg, tip);
  priceChartHolder.replaceChildren(summary, frame, legend);
}

// ----- Test drive tab -----

function fillNotes(listing: Listing): void {
  notesForm.reset();
  const notes = listing.testDrive;
  for (const box of NOTE_BOXES)
    notesForm.querySelector<HTMLTextAreaElement>(`#note-${box}`)!.value =
      notes?.[box] ?? "";
  if (notes?.decision)
    notesForm.querySelector<HTMLInputElement>(
      `input[name=decision][value="${notes.decision}"]`,
    )!.checked = true;
  showNotesErrors({});
  notesStatus.textContent = "";
}

function showNotesErrors(
  errors: Partial<Record<keyof TestDriveInput, string>>,
): void {
  for (const name of ["decision", ...NOTE_BOXES] as const)
    setText(`#${name}-error`, errors[name] ?? "");
}

/** Saves a changed car, keeps Compare's copy current, and redraws the shortlist. */
function saveCarChange(updated: Listing): boolean {
  listings = listings.map((listing) =>
    listing.id === updated.id ? updated : listing,
  );
  const saved = saveListings(listings);
  comparedListings = comparedListings.map((compared) =>
    compared.id === updated.id ? updated : compared,
  );
  syncWithListings();
  if (!comparisonSection.hidden) renderComparison();
  return saved;
}

function saveNotes(): void {
  const listing = detailsListing();
  if (listing === undefined) return;
  const data = new FormData(notesForm);
  const result = parseTestDrive(
    {
      decision: String(data.get("decision") ?? ""),
      drove: String(data.get("drove") ?? ""),
      comfort: String(data.get("comfort") ?? ""),
      visibility: String(data.get("visibility") ?? ""),
      concerns: String(data.get("concerns") ?? ""),
    },
    todayString(),
  );
  if (!result.ok) {
    showNotesErrors(result.errors);
    notesStatus.textContent = "Please fix the highlighted notes.";
    notesStatus.className = "status status-error field-full";
    return;
  }
  showNotesErrors({});
  const saved = saveCarChange(listing.with({ testDrive: result.testDrive }));
  notesStatus.textContent = !saved
    ? "Saved for now, but this browser won't keep it after a refresh."
    : result.testDrive
      ? `Saved ${formatShortDate(todayString())}.`
      : "Notes cleared.";
  notesStatus.className = `status field-full${saved ? "" : " status-error"}`;
}

// ----- Checklist tab -----

/** Draws the open car's checklist: a tickable row per item, each removable. */
function renderChecklist(): void {
  const listing = detailsListing();
  if (listing === undefined) return;
  renderCarMustHaves(listing);
  const items = checklistOrDefault(listing.checklist);
  setText("#checklist-progress", progressText(items));
  checklistList.replaceChildren(
    ...items.map((item) => {
      const row = document.createElement("li");
      row.className = `checklist-item${item.checked ? " is-checked" : ""}`;
      const box = document.createElement("input");
      box.type = "checkbox";
      box.id = `check-${item.id}`;
      box.checked = item.checked;
      box.addEventListener("change", () =>
        changeChecklist(toggleItem(items, item.id)),
      );
      const label = document.createElement("label");
      label.htmlFor = box.id;
      label.textContent = item.label;
      const remove = document.createElement("button");
      remove.type = "button";
      remove.className = "checklist-remove";
      remove.textContent = "✕";
      remove.setAttribute("aria-label", `Remove "${item.label}"`);
      remove.addEventListener("click", () =>
        changeChecklist(removeItem(items, item.id)),
      );
      row.append(box, label, remove);
      return row;
    }),
  );
  if (items.length === 0)
    checklistList.append(
      textElement("li", "checklist-empty", "No items. Add your own below."),
    );
}

function changeChecklist(items: ChecklistItem[]): void {
  const listing = detailsListing();
  if (listing === undefined) return;
  const saved = saveCarChange(listing.with({ checklist: items }));
  setText(
    "#checklist-error",
    saved ? "" : "This browser won't keep the checklist after a refresh.",
  );
  renderChecklist();
}

document
  .querySelector<HTMLFormElement>("#checklist-add-form")!
  .addEventListener("submit", (event) => {
    event.preventDefault();
    const listing = detailsListing();
    if (listing === undefined) return;
    const result = addItem(
      checklistOrDefault(listing.checklist),
      checklistInput.value,
      `mine-${Date.now().toString(36)}`,
    );
    if ("error" in result) {
      setText("#checklist-error", result.error);
      checklistInput.setAttribute("aria-invalid", "");
      return;
    }
    checklistInput.removeAttribute("aria-invalid");
    checklistInput.value = "";
    changeChecklist(result.items);
    checklistInput.focus();
  });

notesForm.addEventListener("submit", (event) => {
  event.preventDefault();
  saveNotes();
});
document
  .querySelector<HTMLButtonElement>("#clear-notes-button")!
  .addEventListener("click", () => {
    notesForm.reset();
    for (const box of NOTE_BOXES)
      notesForm.querySelector<HTMLTextAreaElement>(`#note-${box}`)!.value = "";
    showNotesErrors({});
    notesStatus.textContent = "Cleared. Press Save notes to keep it that way.";
    notesStatus.className = "status field-full";
  });
for (const button of detailsTabs) {
  button.addEventListener("click", () =>
    showDetailsTab(button.dataset.tab as DetailsTab),
  );
  // Arrow keys move between tabs, as screen reader users expect.
  button.addEventListener("keydown", (event) => {
    if (event.key !== "ArrowRight" && event.key !== "ArrowLeft") return;
    const i = detailsTabs.indexOf(button);
    const next =
      detailsTabs[
        (i + (event.key === "ArrowRight" ? 1 : -1) + detailsTabs.length) %
          detailsTabs.length
      ];
    showDetailsTab(next.dataset.tab as DetailsTab);
    next.focus();
  });
}
document
  .querySelector<HTMLButtonElement>("#close-details-button")!
  .addEventListener("click", () => detailsDialog.close());
detailsDialog.addEventListener("click", (event) => {
  if (event.target === detailsDialog) detailsDialog.close();
});
detailsDialog.addEventListener("close", () => {
  if (detailsId !== null) highlightCard(detailsId);
  detailsId = null;
});

// ----- Quote tab -----

const quoteForm = document.querySelector<HTMLFormElement>("#quote-form")!;
const addOnRows =
  document.querySelector<HTMLUListElement>("#quote-addon-rows")!;
const quoteResult = document.querySelector<HTMLDivElement>("#quote-result")!;
const quoteStatus =
  document.querySelector<HTMLParagraphElement>("#quote-status")!;
const quoteWarning =
  document.querySelector<HTMLParagraphElement>("#quote-warning")!;
const QUOTE_BOXES = [
  "salePrice",
  "docFee",
  "taxPercent",
  "titleFees",
  "downPayment",
  "months",
  "apr",
] as const;

function quoteBox(name: (typeof QUOTE_BOXES)[number]): HTMLInputElement {
  return document.querySelector<HTMLInputElement>(`#quote-${name}`)!;
}

/** Fills the Quote tab from the car's saved quote, or starts it at the listed price. */
function fillQuote(listing: Listing): void {
  const quote = listing.quote;
  const text = (value: number | undefined) =>
    value === undefined ? "" : value.toLocaleString("en-US");
  quoteBox("salePrice").value = text(quote?.salePrice ?? listing.price);
  quoteBox("docFee").value = quote ? text(quote.docFee) : "";
  quoteBox("taxPercent").value = quote ? String(quote.taxPercent) : "";
  quoteBox("titleFees").value = quote ? text(quote.titleFees) : "";
  quoteBox("downPayment").value = quote ? text(quote.downPayment) : "";
  quoteBox("months").value = quote?.months ? String(quote.months) : "";
  quoteBox("apr").value = quote?.months ? String(quote.apr) : "";
  addOnRows.replaceChildren(
    ...(quote?.addOns ?? []).map((addOn) =>
      addOnRow(addOn.name, addOn.price.toLocaleString("en-US")),
    ),
  );
  showQuoteErrors({ fields: {}, addOns: {} });
  quoteStatus.textContent = quote
    ? `Saved ${formatShortDate(quote.date)}.`
    : "No quote saved for this car yet.";
  quoteStatus.className = "status";
  updateQuoteResult();
}

/** One add-on: a name, a price and a remove button. */
function addOnRow(name = "", price = ""): HTMLLIElement {
  const row = document.createElement("li");
  row.className = "quote-addon";
  const n = addOnRows.children.length + Date.now();
  const nameBox = document.createElement("input");
  nameBox.className = "addon-name";
  nameBox.value = name;
  nameBox.placeholder = "Add-on, like paint protection";
  nameBox.setAttribute("aria-label", "Add-on name");
  nameBox.id = `addon-name-${n}`;
  const priceBox = document.createElement("input");
  priceBox.className = "addon-price";
  priceBox.value = price;
  priceBox.inputMode = "decimal";
  priceBox.placeholder = "$";
  priceBox.setAttribute("aria-label", "Add-on price in dollars");
  const remove = document.createElement("button");
  remove.type = "button";
  remove.className = "checklist-remove";
  remove.textContent = "✕";
  remove.setAttribute("aria-label", "Remove this add-on");
  remove.addEventListener("click", () => {
    row.remove();
    updateQuoteResult();
  });
  const error = textElement("p", "error addon-error", "");
  error.setAttribute("aria-live", "polite");
  row.append(nameBox, priceBox, remove, error);
  return row;
}

function readQuote(): QuoteInput {
  return {
    salePrice: quoteBox("salePrice").value,
    docFee: quoteBox("docFee").value,
    taxPercent: quoteBox("taxPercent").value,
    titleFees: quoteBox("titleFees").value,
    downPayment: quoteBox("downPayment").value,
    months: quoteBox("months").value,
    apr: quoteBox("apr").value,
    addOns: [...addOnRows.querySelectorAll<HTMLLIElement>(".quote-addon")].map(
      (row) => ({
        name: row.querySelector<HTMLInputElement>(".addon-name")!.value,
        price: row.querySelector<HTMLInputElement>(".addon-price")!.value,
      }),
    ),
  };
}

function showQuoteErrors(errors: QuoteErrors): void {
  for (const name of QUOTE_BOXES) {
    const message = errors.fields[name] ?? "";
    setText(`#quote-${name}-error`, message);
    quoteBox(name).toggleAttribute("aria-invalid", message !== "");
  }
  [...addOnRows.children].forEach((row, i) => {
    row.querySelector(".addon-error")!.textContent = errors.addOns[i] ?? "";
  });
}

/** Shows the totals as you type, once the quote adds up; nothing is saved until Save quote. */
function updateQuoteResult(): void {
  const result = parseQuote(readQuote(), todayString());
  if (!result.ok) {
    quoteResult.replaceChildren(
      textElement(
        "p",
        "quote-hint",
        "Fill in the sale price, and the loan length and APR if you're financing, to see the total.",
      ),
    );
    return;
  }
  const quote = result.quote;
  const totals = quoteTotals(quote);
  const dollars = (amount: number) =>
    amount.toLocaleString("en-US", { style: "currency", currency: "USD" });
  const line = (label: string, amount: string) => {
    const row = document.createElement("div");
    row.append(textElement("dt", "", label), textElement("dd", "", amount));
    return row;
  };
  const breakdown = document.createElement("dl");
  breakdown.className = "quote-breakdown";
  breakdown.append(
    line("Sale price", dollars(quote.salePrice)),
    line("Doc fee", dollars(quote.docFee)),
    line(`Add-ons (${quote.addOns.length})`, dollars(totals.addOnTotal)),
    line(`Sales tax (${quote.taxPercent}%)`, dollars(totals.tax)),
    line("Title & registration", dollars(quote.titleFees)),
  );
  const outTheDoor = textElement("p", "quote-big", dollars(totals.outTheDoor));
  outTheDoor.prepend(textElement("span", "", "Out the door "));
  const pieces: HTMLElement[] = [outTheDoor, breakdown];
  if (totals.borrowed > 0) {
    const monthly = textElement("p", "quote-big", dollars(totals.monthly));
    monthly.prepend(textElement("span", "", "Monthly "));
    pieces.push(
      monthly,
      textElement(
        "p",
        "quote-note",
        `${quote.months} months at ${quote.apr}% APR on ${dollars(totals.borrowed)} borrowed · ${dollars(totals.totalInterest)} in interest`,
      ),
    );
  }
  const total = textElement("p", "quote-big", dollars(totals.totalPaid));
  total.prepend(textElement("span", "", "Total you'd pay "));
  pieces.push(
    total,
    textElement(
      "p",
      "quote-note",
      totals.borrowed > 0
        ? `${dollars(quote.downPayment)} down + ${quote.months} payments of ${dollars(totals.monthly)}`
        : "Paid in full up front, no loan",
    ),
  );
  quoteResult.replaceChildren(...pieces);
}

quoteForm.addEventListener("input", updateQuoteResult);
quoteForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const listing = detailsListing();
  if (listing === undefined) return;
  const result = parseQuote(readQuote(), todayString());
  if (!result.ok) {
    showQuoteErrors(result.errors);
    quoteStatus.textContent = "Please fix the highlighted boxes.";
    quoteStatus.className = "status status-error";
    return;
  }
  showQuoteErrors({ fields: {}, addOns: {} });
  const saved = saveCarChange(listing.with({ quote: result.quote }));
  quoteStatus.textContent = saved
    ? `Saved ${formatShortDate(result.quote.date)}.`
    : "Saved for now, but this browser won't keep it after a refresh.";
  quoteStatus.className = saved ? "status" : "status status-error";
});
document
  .querySelector<HTMLButtonElement>("#quote-add-addon")!
  .addEventListener("click", () => {
    if (addOnRows.children.length >= MAX_ADD_ONS) return;
    const row = addOnRow();
    addOnRows.append(row);
    row.querySelector<HTMLInputElement>(".addon-name")!.focus();
  });
document
  .querySelector<HTMLButtonElement>("#clear-quote-button")!
  .addEventListener("click", () => {
    const listing = detailsListing();
    if (listing === undefined) return;
    const saved = saveCarChange(listing.with({ quote: undefined }));
    fillQuote(detailsListing()!);
    quoteStatus.textContent = saved
      ? "Quote cleared."
      : "This browser won't keep that after a refresh.";
  });

/** Compare's dealer quote rows: out the door, loan, monthly, and total, lowest in green. */
function quoteRows(ordered: Listing[]): HTMLTableRowElement[] {
  if (ordered.every((listing) => listing.quote === undefined)) return [];
  const totals = ordered.map((listing) =>
    listing.quote ? quoteTotals(listing.quote) : null,
  );
  const money = (
    label: string,
    pick: (t: ReturnType<typeof quoteTotals>) => number,
  ) => {
    const values = totals.map((t) => (t ? pick(t) : null));
    const known = values.filter((v): v is number => v !== null && v > 0);
    const best = known.length >= 2 ? Math.min(...known) : null;
    return tableRow(
      label,
      values.map((value) => {
        if (value === null) return { text: "No quote yet", isBest: false };
        const cell: ComparisonCell = {
          text: formatPrice(Math.round(value)),
          isBest: best !== null && value === best,
        };
        if (best !== null && value > best)
          cell.behind = `+${formatPrice(Math.round(value - best))}`;
        return cell;
      }),
    );
  };
  return [
    money("Out-the-door price", (t) => t.outTheDoor),
    tableRow(
      "Loan",
      ordered.map((listing) => ({
        text: !listing.quote
          ? "No quote yet"
          : listing.quote.months > 0
            ? `${listing.quote.months} months at ${listing.quote.apr}%`
            : "No loan",
        isBest: false,
      })),
    ),
    money("Monthly payment", (t) => t.monthly),
    money("Total you'd pay", (t) => t.totalPaid),
  ];
}

// ----- Inspection tab -----

const inspectionForm =
  document.querySelector<HTMLFormElement>("#inspection-form")!;
const inspectionNotes =
  document.querySelector<HTMLTextAreaElement>("#inspection-notes")!;
const repairRows = document.querySelector<HTMLUListElement>("#repair-rows")!;
const inspectionResult =
  document.querySelector<HTMLDivElement>("#inspection-result")!;
const inspectionStatus =
  document.querySelector<HTMLParagraphElement>("#inspection-status")!;
const repairsWarning =
  document.querySelector<HTMLParagraphElement>("#repairs-warning")!;

/** Fills the Inspection tab from the car's saved inspection, with one empty repair to start. */
function fillInspection(listing: Listing): void {
  const inspection = listing.inspection;
  inspectionNotes.value = inspection?.notes ?? "";
  const rows = (inspection?.repairs ?? []).map((repair) =>
    repairRow(repair.name, repair.cost.toLocaleString("en-US"), repair.urgent),
  );
  repairRows.replaceChildren(...(rows.length > 0 ? rows : [repairRow()]));
  showInspectionErrors({ repairs: {} });
  inspectionStatus.textContent = inspection
    ? `Saved ${formatShortDate(inspection.date)}.`
    : "No inspection saved for this car yet.";
  inspectionStatus.className = "status";
  updateInspectionResult();
}

/** One repair: what it is, the estimate, whether it's urgent, and a remove button. */
function repairRow(name = "", cost = "", urgent = false): HTMLLIElement {
  const row = document.createElement("li");
  row.className = "repair-row";
  const n = `${repairRows.children.length}-${Date.now()}`;
  const nameBox = document.createElement("input");
  nameBox.className = "repair-name";
  nameBox.value = name;
  nameBox.placeholder = "Repair, like front brake pads";
  nameBox.setAttribute("aria-label", "Repair");
  const costBox = document.createElement("input");
  costBox.className = "repair-cost";
  costBox.value = cost;
  costBox.inputMode = "decimal";
  costBox.placeholder = "$";
  costBox.setAttribute("aria-label", "Repair estimate in dollars");
  const urgentBox = document.createElement("input");
  urgentBox.type = "checkbox";
  urgentBox.className = "repair-urgent";
  urgentBox.id = `repair-urgent-${n}`;
  urgentBox.checked = urgent;
  const urgentLabel = document.createElement("label");
  urgentLabel.className = "repair-urgent-label";
  urgentLabel.htmlFor = urgentBox.id;
  urgentLabel.append(urgentBox, " Fix right away");
  const remove = document.createElement("button");
  remove.type = "button";
  remove.className = "checklist-remove";
  remove.textContent = "✕";
  remove.setAttribute("aria-label", "Remove this repair");
  remove.addEventListener("click", () => {
    row.remove();
    updateInspectionResult();
  });
  const error = textElement("p", "error repair-error", "");
  error.setAttribute("aria-live", "polite");
  row.append(nameBox, costBox, urgentLabel, remove, error);
  return row;
}

function readInspection(): InspectionInput {
  return {
    notes: inspectionNotes.value,
    repairs: [...repairRows.querySelectorAll<HTMLLIElement>(".repair-row")].map(
      (row) => ({
        name: row.querySelector<HTMLInputElement>(".repair-name")!.value,
        cost: row.querySelector<HTMLInputElement>(".repair-cost")!.value,
        urgent: row.querySelector<HTMLInputElement>(".repair-urgent")!.checked,
      }),
    ),
  };
}

function showInspectionErrors(errors: InspectionErrors): void {
  setText("#inspection-notes-error", errors.notes ?? "");
  inspectionNotes.toggleAttribute("aria-invalid", errors.notes !== undefined);
  [...repairRows.children].forEach((row, i) => {
    row.querySelector(".repair-error")!.textContent = errors.repairs[i] ?? "";
  });
}

/** Shows what the urgent repairs add, as you type; nothing is saved until Save inspection. */
function updateInspectionResult(): void {
  const listing = detailsListing();
  if (!listing) return;
  const result = parseInspection(readInspection(), todayString());
  if (!result.ok) {
    inspectionResult.replaceChildren(
      textElement(
        "p",
        "quote-hint",
        "Give each repair a name and an estimate in dollars to see the total.",
      ),
    );
    return;
  }
  const draft = listing.with({ inspection: result.inspection ?? undefined });
  const totals = repairTotals(draft.inspection);
  const after = totalAfterRepairs(draft);
  const dollars = (amount: number) => formatPrice(Math.round(amount));
  const line = (label: string, amount: string) => {
    const row = document.createElement("div");
    row.append(textElement("dt", "", label), textElement("dd", "", amount));
    return row;
  };
  const breakdown = document.createElement("dl");
  breakdown.className = "quote-breakdown";
  breakdown.append(
    line(
      after.fromQuote ? "Dealer's out-the-door price" : "Asking price",
      dollars(after.base),
    ),
    line(
      `Fix right away (${totals.urgentCount})`,
      `+ ${dollars(totals.urgent)}`,
    ),
  );
  const big = textElement("p", "quote-big", dollars(after.total));
  big.prepend(textElement("span", "", "After urgent repairs "));
  const pieces: HTMLElement[] = [big, breakdown];
  if (totals.later > 0)
    pieces.push(
      textElement(
        "p",
        "quote-note",
        `Repairs that can wait: ${dollars(totals.later)}, not included above.`,
      ),
    );
  if (!after.fromQuote)
    pieces.push(
      textElement(
        "p",
        "quote-note",
        "No dealer quote yet, so this starts from the asking price. Save one in the Quote tab to start from the out-the-door price instead.",
      ),
    );
  inspectionResult.replaceChildren(...pieces);
}

inspectionForm.addEventListener("input", updateInspectionResult);
inspectionForm.addEventListener("change", updateInspectionResult);
inspectionForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const listing = detailsListing();
  if (listing === undefined) return;
  const result = parseInspection(readInspection(), todayString());
  if (!result.ok) {
    showInspectionErrors(result.errors);
    inspectionStatus.textContent = "Please fix the highlighted boxes.";
    inspectionStatus.className = "status status-error";
    return;
  }
  showInspectionErrors({ repairs: {} });
  const saved = saveCarChange(
    listing.with({ inspection: result.inspection ?? undefined }),
  );
  inspectionStatus.textContent = !saved
    ? "Saved for now, but this browser won't keep it after a refresh."
    : result.inspection
      ? `Saved ${formatShortDate(result.inspection.date)}.`
      : "Nothing to save yet: add what the mechanic found or a repair.";
  inspectionStatus.className = saved ? "status" : "status status-error";
});
document
  .querySelector<HTMLButtonElement>("#add-repair")!
  .addEventListener("click", () => {
    if (repairRows.children.length >= MAX_REPAIRS) return;
    const row = repairRow();
    repairRows.append(row);
    row.querySelector<HTMLInputElement>(".repair-name")!.focus();
  });
document
  .querySelector<HTMLButtonElement>("#clear-inspection-button")!
  .addEventListener("click", () => {
    const listing = detailsListing();
    if (listing === undefined) return;
    const saved = saveCarChange(listing.with({ inspection: undefined }));
    fillInspection(detailsListing()!);
    inspectionStatus.textContent = saved
      ? "Inspection cleared."
      : "This browser won't keep that after a refresh.";
  });

/** Compare's repair rows: the urgent repairs, and the total after them, lowest in green. */
function inspectionRows(ordered: Listing[]): HTMLTableRowElement[] {
  if (ordered.every((listing) => listing.inspection === undefined)) return [];
  const totals = ordered.map(totalAfterRepairs);
  const best =
    ordered.length >= 2 ? Math.min(...totals.map((t) => t.total)) : null;
  return [
    tableRow(
      "Urgent repairs",
      ordered.map((listing) => {
        if (!listing.inspection)
          return { text: "No inspection yet", isBest: false };
        const { urgent, urgentCount } = repairTotals(listing.inspection);
        return {
          text: urgentCount === 0 ? "None" : formatPrice(Math.round(urgent)),
          isBest: false,
          note:
            urgentCount === 0
              ? undefined
              : `${urgentCount} repair${urgentCount === 1 ? "" : "s"}`,
        };
      }),
    ),
    tableRow(
      "Total after urgent repairs",
      totals.map((t) => {
        const cell: ComparisonCell = {
          text: formatPrice(Math.round(t.total)),
          isBest: best !== null && t.total === best,
          note: t.fromQuote
            ? "Out the door + repairs"
            : "Asking price + repairs",
        };
        if (best !== null && t.total > best)
          cell.behind = `+${formatPrice(Math.round(t.total - best))}`;
        return cell;
      }),
    ),
  ];
}

// ---------- Getting it home (Costs tab) ----------

const DELIVERY_BOXES = {
  shipping: { label: "Shipping quote ($)", min: 0, max: 50000 },
  mpg: { label: "MPG on the highway", min: 5, max: 150 },
  gasPrice: { label: "Gas ($ a gallon)", min: 0.5, max: 20 },
  ticket: { label: "Ticket to get there ($, optional)", min: 0, max: 10000 },
  hotel: { label: "Hotel ($, optional)", min: 0, max: 10000 },
} as const;
type DeliveryBox = keyof typeof DELIVERY_BOXES;

/**
 * Ship it or pick it up: what getting the car home costs, the drive's miles and gas for a
 * pickup, and whether it still saves money over the cheapest saved car near home.
 */
function gettingHomeSection(listing: Listing): HTMLElement {
  const section = document.createElement("section");
  section.className = "loan getting-home";
  section.append(
    textElement("h3", "loan-heading", "Getting it home"),
    textElement(
      "p",
      "loan-note",
      `Ship it or pick it up, and see if this car still saves money over your cheapest saved car within ${NEARBY_MILES} miles of home.`,
    ),
  );

  const saved = listing.delivery;
  const methods = document.createElement("fieldset");
  methods.className = "answer-group";
  const legend = document.createElement("legend");
  legend.className = "visually-hidden";
  legend.textContent = "How you'd get it";
  methods.append(legend);
  const methodRadios = (["ship", "pickup"] as const).map((method) => {
    const option = document.createElement("label");
    option.className = "answer-option";
    const radio = document.createElement("input");
    radio.type = "radio";
    radio.name = `delivery-${listing.id}`;
    radio.value = method;
    radio.checked = (saved?.method ?? "ship") === method;
    option.append(
      radio,
      textElement("span", "", method === "ship" ? "Ship it" : "Pick it up"),
    );
    methods.append(option);
    return radio;
  });

  const form = document.createElement("form");
  form.className = "loan-form";
  form.noValidate = true;
  const boxes = {} as Record<DeliveryBox, HTMLInputElement>;
  const wrappers = {} as Record<DeliveryBox, HTMLDivElement>;
  for (const name of Object.keys(DELIVERY_BOXES) as DeliveryBox[]) {
    const box = loanBox(
      saved?.[name] === undefined ? "" : saved[name]!.toLocaleString("en-US"),
      name === "gasPrice" ? DEFAULT_GAS_PRICE.toFixed(2) : "",
    );
    box.id = `delivery-${name}-${listing.id}`;
    const label = document.createElement("label");
    label.htmlFor = box.id;
    label.textContent = DELIVERY_BOXES[name].label;
    const wrapper = document.createElement("div");
    wrapper.className = "loan-field";
    wrapper.append(label, box);
    form.append(wrapper);
    boxes[name] = box;
    wrappers[name] = wrapper;
  }
  form.addEventListener("submit", (event) => event.preventDefault());

  const drive = textElement("p", "loan-note", "");
  const homeForm = homeZipForm(() => update());
  const result = document.createElement("div");
  result.className = "loan-result";
  result.setAttribute("aria-live", "polite");

  let epaMpg: number | null = null;
  const update = () => {
    const latest = detailsListing() ?? listing;
    const method = methodRadios[1].checked ? "pickup" : "ship";
    const pickup = method === "pickup";
    wrappers.shipping.hidden = pickup;
    for (const name of ["mpg", "gasPrice", "ticket", "hotel"] as const)
      wrappers[name].hidden = !pickup;
    boxes.mpg.placeholder =
      epaMpg === null
        ? ""
        : `${epaMpg} (EPA${latest.specsId === undefined ? ", lowest version" : ""})`;
    homeForm.hidden = serviceHome !== null;

    // Read the boxes that show; a bad one is flagged and nothing is saved until it's fixed.
    const delivery: Delivery = { method };
    const errors: string[] = [];
    for (const name of Object.keys(DELIVERY_BOXES) as DeliveryBox[]) {
      if (wrappers[name].hidden) continue;
      const parsed = parseAmount(boxes[name].value, DELIVERY_BOXES[name]);
      boxes[name].toggleAttribute("aria-invalid", "error" in parsed);
      if ("error" in parsed) errors.push(parsed.error);
      else if (parsed.value !== undefined) delivery[name] = parsed.value;
    }
    if (errors.length > 0) {
      result.replaceChildren(
        ...errors.map((error) => textElement("p", "error", error)),
      );
      return;
    }
    if (JSON.stringify(delivery) !== JSON.stringify(latest.delivery ?? null))
      saveCarChange(latest.with({ delivery }));

    const miles =
      serviceHome && latest.location
        ? drivingMiles(latest.location, serviceHome)
        : null;
    drive.hidden = !pickup;
    drive.textContent =
      miles === null
        ? latest.location
          ? "Enter your ZIP code below to work out the drive home."
          : "Add this car's ZIP code (press Edit on its card) to work out the drive home."
        : `About ${miles.toLocaleString("en-US")} driving miles from ${latest.location!.label} to ${serviceHome!.label} (estimated from the straight-line distance).`;

    if (!pickup && delivery.shipping === undefined) {
      result.replaceChildren(
        textElement(
          "p",
          "loan-totals",
          "Type the shipping quote you got to see if this car still saves money.",
        ),
      );
      return;
    }
    const cost = gettingHomeCost(delivery, miles, epaMpg);
    if (cost === null) {
      result.replaceChildren(
        textElement(
          "p",
          "loan-totals",
          miles === null
            ? "CarPick needs both ZIP codes to work out the drive."
            : "Type the car's MPG to work out the gas.",
        ),
      );
      return;
    }
    const lines: HTMLElement[] = [];
    const big = textElement("p", "loan-monthly", formatPrice(cost.total));
    big.append(
      textElement("span", "", pickup ? " to pick it up" : " to ship it"),
    );
    lines.push(big);
    if (cost.gas !== undefined && cost.miles !== undefined)
      lines.push(
        textElement(
          "p",
          "loan-totals",
          `Gas: about ${formatPrice(cost.gas)} for ${cost.miles.toLocaleString("en-US")} miles at ${delivery.mpg ?? epaMpg} mpg and $${(delivery.gasPrice ?? DEFAULT_GAS_PRICE).toFixed(2)} a gallon`,
        ),
      );
    if (serviceHome !== null) {
      const verdict = compareWithNearby(
        latest,
        cost.total,
        listings,
        serviceHome,
      );
      lines.push(
        verdict.kind === "no-nearby"
          ? textElement(
              "p",
              "loan-totals",
              `None of your other saved cars is within ${NEARBY_MILES} miles of ${serviceHome.label}, so there's nothing nearby to compare with.`,
            )
          : textElement(
              "p",
              `far-verdict ${verdict.savings >= 0 ? "is-saving" : "is-costing"}`,
              verdict.text,
            ),
      );
    }
    result.replaceChildren(...lines);
  };

  methods.addEventListener("change", update);
  form.addEventListener("input", update);
  section.append(methods, form, drive, homeForm, result);
  update();
  void specsRequest(listing, listing.specsId)
    .then((specs) => {
      const gas = specs.filter((version) => !version.isElectric);
      if (gas.length === 0) return;
      // Without a picked version, the thirstiest one, so the gas isn't underestimated.
      epaMpg = Math.min(...gas.map((version) => version.highwayMpg));
      if (section.isConnected) update();
    })
    .catch(() => undefined);
  return section;
}

/** A box for the user's ZIP, shown until it's known; calls back once it's found. */
function homeZipForm(onFound: () => void): HTMLFormElement {
  const form = document.createElement("form");
  form.className = "home-zip-form";
  form.noValidate = true;
  const input = document.createElement("input");
  input.id = `home-zip-${Date.now().toString(36)}`;
  input.inputMode = "numeric";
  input.maxLength = 5;
  input.autocomplete = "postal-code";
  input.placeholder = "47901";
  const label = document.createElement("label");
  label.htmlFor = input.id;
  label.textContent = "Your ZIP code";
  const button = document.createElement("button");
  button.type = "submit";
  button.className = "button-secondary";
  button.textContent = "Save";
  const error = textElement("p", "error", "");
  error.setAttribute("aria-live", "polite");
  form.append(label, input, button, error);
  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    const zip = input.value.trim();
    if (!isZipCode(zip)) {
      error.textContent = "Enter your 5-digit ZIP code, like 47901.";
      return;
    }
    error.textContent = `Finding ${zip} on the map…`;
    const resolved = await resolveLocation(zip, undefined);
    if ("error" in resolved || resolved.location === undefined) {
      error.textContent =
        "error" in resolved ? resolved.error : "Couldn't find that ZIP code.";
      return;
    }
    error.textContent = rememberHome(resolved.location)
      ? ""
      : "This browser won't keep the ZIP after a refresh.";
    onFound();
  });
  return form;
}

// ---------- Must-have features ----------

const featurePicks = document.querySelector<HTMLDivElement>("#feature-picks")!;
const featureInput = document.querySelector<HTMLInputElement>("#feature-new")!;
const ANSWER_CHOICES: { value: FeatureAnswer | ""; label: string }[] = [
  { value: "yes", label: "Has it" },
  { value: "no", label: "Doesn't" },
  { value: "", label: "Not sure" },
];

/** The sidebar's pills: every common feature, plus the user's own, picked ones lit. */
function renderFeaturePicks(): void {
  const custom = mustHaves.filter(
    (feature) => !FEATURE_OPTIONS.some((option) => option.id === feature.id),
  );
  featurePicks.replaceChildren(
    ...[...FEATURE_OPTIONS, ...custom].map((feature) => {
      const picked = mustHaves.some((f) => f.id === feature.id);
      const pill = document.createElement("button");
      pill.type = "button";
      pill.className = "feature-pill";
      pill.textContent = feature.label;
      pill.setAttribute("aria-pressed", String(picked));
      pill.addEventListener("click", () =>
        changeMustHaves(toggleMustHave(mustHaves, feature)),
      );
      return pill;
    }),
  );
}

/** Under the pills: each picked feature as Dealbreaker or Nice to have. */
function renderDealbreakerList(): void {
  const list = document.querySelector<HTMLUListElement>("#dealbreaker-list")!;
  list.replaceChildren(
    ...mustHaves.map((feature) => {
      const row = document.createElement("li");
      const group = document.createElement("fieldset");
      group.className = "answer-group dealbreaker-choice";
      const legend = document.createElement("legend");
      legend.textContent = feature.label;
      group.append(legend);
      for (const [isDealbreaker, label] of [
        [true, "Dealbreaker"],
        [false, "Nice to have"],
      ] as const) {
        const option = document.createElement("label");
        option.className = "answer-option";
        const radio = document.createElement("input");
        radio.type = "radio";
        radio.name = `priority-${feature.id}`;
        radio.checked = (feature.dealbreaker ?? false) === isDealbreaker;
        radio.addEventListener("change", () =>
          changeMustHaves(setDealbreaker(mustHaves, feature.id, isDealbreaker)),
        );
        option.append(radio, textElement("span", "", label));
        group.append(option);
      }
      row.append(group);
      return row;
    }),
  );
}

function changeMustHaves(next: Feature[]): void {
  mustHaves = next;
  const saved = saveMustHaves(mustHaves);
  setText(
    "#feature-error",
    saved ? "" : "This browser won't keep your must-haves after a refresh.",
  );
  renderFeaturePicks();
  renderDealbreakerList();
  renderListings();
  if (!comparisonSection.hidden) renderComparison();
}

/** The Checklist tab's must-haves: Has it / Doesn't / Not sure for each, then what to ask. */
function renderCarMustHaves(listing: Listing): void {
  renderVinResult(listing);
  renderDealerDetails(listing);
  const rows = document.querySelector<HTMLUListElement>("#must-have-rows")!;
  const ask = document.querySelector<HTMLDivElement>("#ask-dealer")!;
  if (mustHaves.length === 0) {
    rows.replaceChildren(
      textElement(
        "li",
        "checklist-empty",
        "Pick the features you want under Your must-haves in the sidebar, then mark this car here.",
      ),
    );
    ask.replaceChildren();
    return;
  }
  rows.replaceChildren(
    ...mustHaves.map((feature) => {
      const row = document.createElement("li");
      row.className = "must-have-row";
      const group = document.createElement("fieldset");
      group.className = "answer-group";
      const legend = document.createElement("legend");
      legend.textContent = feature.label;
      if (feature.dealbreaker)
        legend.append(textElement("span", "dealbreaker-tag", "Dealbreaker"));
      group.append(legend);
      const current = listing.features?.[feature.id] ?? "";
      for (const choice of ANSWER_CHOICES) {
        const option = document.createElement("label");
        option.className = "answer-option";
        const radio = document.createElement("input");
        radio.type = "radio";
        radio.name = `must-${feature.id}`;
        radio.value = choice.value;
        radio.checked = current === choice.value;
        radio.addEventListener("change", () => {
          const latest = detailsListing();
          if (latest === undefined) return;
          saveCarChange(
            latest.with({
              features: setAnswer(
                latest.features,
                feature.id,
                choice.value === "" ? undefined : choice.value,
              ),
              // The user's own answer now, so it's no longer "filled in".
              featureSources: withoutSource(latest.featureSources, feature.id),
            }),
          );
          renderCarMustHaves(detailsListing()!);
        });
        option.append(radio, textElement("span", "", choice.label));
        group.append(option);
      }
      row.append(group);
      const source = listing.featureSources?.[feature.id];
      if (source && current === "yes")
        row.append(textElement("p", "fill-note", sourceNote(source)));
      const fitment =
        listing.vinCheck && vinMatches(listing.vinCheck, listing)
          ? listing.vinCheck.equipment[feature.id]
          : undefined;
      // A VIN fill-in already says it's standard; don't say it twice.
      if (fitment && !(source === "vin" && current === "yes")) {
        // Say so when the user's own answer disagrees with NHTSA; their answer still stands.
        const disagrees =
          (fitment === "Standard" && current === "no") ||
          (fitment === "Not Available" && current === "yes");
        row.append(
          textElement(
            "p",
            `fitment-note fitment-${disagrees ? "optional" : fitment === "Standard" ? "standard" : fitment === "Optional" ? "optional" : "none"}`,
            `${fitmentNote(fitment)}${disagrees ? ". You marked it differently, so double-check this car." : ""}`,
          ),
        );
      }
      return row;
    }),
  );
  const status = mustHaveStatus(mustHaves, listing.features);
  const heading = textElement(
    "strong",
    "",
    status.ask.length > 0
      ? `Ask the dealer (${status.ask.length})`
      : "Nothing left to ask the dealer",
  );
  const list = document.createElement("ul");
  list.append(
    ...dealbreakersFirst(status.ask).map((feature) => {
      const item = textElement("li", "", feature.label);
      if (feature.dealbreaker)
        item.append(textElement("span", "dealbreaker-tag", "Dealbreaker"));
      return item;
    }),
  );
  ask.className = `ask-dealer${status.ask.length > 0 ? " has-questions" : ""}`;
  ask.replaceChildren(heading, list);
  if (status.ask.length > 0) ask.append(...copyQuestions(listing, status.ask));
}

// ---------- Dealer details (in the Checklist tab) ----------

const dealerForm = document.querySelector<HTMLFormElement>(
  "#dealer-details-form",
)!;
const dealerText = document.querySelector<HTMLTextAreaElement>("#dealer-text")!;
const dealerLink = document.querySelector<HTMLAnchorElement>(
  "#dealer-listing-link",
)!;
const dealerRefresh =
  document.querySelector<HTMLButtonElement>("#dealer-refresh")!;
/** The car whose dealer details are showing, so a new car starts with an empty box. */
let dealerDetailsFor: string | null = null;

/** Shows the car's listing link and refresh button, when it was saved from a dealer listing. */
function renderDealerDetails(listing: Listing): void {
  if (dealerDetailsFor !== listing.id) {
    dealerText.value = "";
    setText("#dealer-status", "");
    dealerDetailsFor = listing.id;
  }
  const link = listing.found?.listingUrl;
  dealerLink.hidden = !link;
  if (link) dealerLink.href = link;
  dealerRefresh.hidden = carVin(listing) === undefined;
  dealerRefresh.textContent = dealerData
    ? "Refresh from auto.dev"
    : "Refresh from VIN";
}

/** The car's VIN: from its dealer listing, or from a VIN check on a car added by hand. */
function carVin(listing: Listing): string | undefined {
  return listing.found?.vin ?? listing.vinCheck?.vin;
}

/** Every must-have CarPick can look for: the common ones and the user's own. */
function knownFeatures(): Feature[] {
  const custom = mustHaves.filter(
    (feature) => !FEATURE_OPTIONS.some((option) => option.id === feature.id),
  );
  return [...FEATURE_OPTIONS, ...custom];
}

/** Says which features were found and marked, by name. */
function foundMessage(before: Listing, after: Listing, where: string): string {
  const marked = knownFeatures().filter(
    (feature) =>
      before.features?.[feature.id] === undefined &&
      after.features?.[feature.id] === "yes",
  );
  return marked.length === 0
    ? `Nothing new from ${where}: every feature it shows was already answered.`
    : `Marked Has it from ${where}: ${marked.map((feature) => feature.label).join(", ")}.`;
}

dealerForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const listing = detailsListing();
  if (listing === undefined) return;
  const text = dealerText.value.trim();
  if (text === "") {
    setText(
      "#dealer-status",
      "Paste the features from the dealer's page first.",
    );
    return;
  }
  const found = featuresInText(text, knownFeatures());
  if (found.length === 0) {
    setText(
      "#dealer-status",
      "Didn't find any must-haves in that text. Copy the listing's features or options list.",
    );
    return;
  }
  const updated = listing.with(fillAnswers(listing, found, "listing"));
  saveCarChange(updated);
  setText(
    "#dealer-status",
    foundMessage(listing, updated, "the dealer listing"),
  );
  renderCarMustHaves(detailsListing()!);
});

dealerRefresh.addEventListener("click", async () => {
  const listing = detailsListing();
  const vin = listing === undefined ? undefined : carVin(listing);
  if (listing === undefined || !vin) return;
  dealerRefresh.disabled = true;
  setText(
    "#dealer-status",
    dealerData
      ? "Reading this car's listing and VIN again…"
      : "Reading this car's VIN again…",
  );
  const facts = dealerData ? await fetchListingFacts(vin) : undefined;
  let check: VinCheck | undefined;
  try {
    check = await checkVin(vin, todayString());
  } catch {
    // NHTSA can't be reached right now; the listing still counts.
  }
  dealerRefresh.disabled = false;
  const latest = detailsListing();
  if (latest === undefined || latest.id !== listing.id) return;
  if (facts === undefined && check === undefined) {
    setText(
      "#dealer-status",
      dealerData
        ? "Couldn't reach auto.dev or NHTSA. Try again in a moment."
        : `Couldn't reach NHTSA. Try again in a moment. ${extrasMissing}`,
    );
    return;
  }
  let updated = latest;
  if (facts)
    updated = updated.with({
      found: {
        ...updated.found,
        drivetrain: facts.drivetrain,
        seats: facts.seats,
        factsChecked: true,
      },
      ...fillAnswers(updated, featuresFromListing(facts), "listing"),
    });
  if (check && vinMatches(check, updated))
    updated = updated.with({
      vinCheck: check,
      ...fillAnswers(updated, standardFeatures(check), "vin"),
    });
  saveCarChange(updated);
  setText(
    "#dealer-status",
    foundMessage(latest, updated, "auto.dev and the VIN"),
  );
  renderCarMustHaves(detailsListing()!);
});

/** The message for the dealer, and a button that copies it to paste into a text or email. */
function copyQuestions(listing: Listing, questions: Feature[]): HTMLElement[] {
  const message = dealerMessage(
    { title: listing.title, price: listing.price, vin: listing.vinCheck?.vin },
    questions,
  );
  const preview = textElement("p", "dealer-message", message);
  const button = document.createElement("button");
  button.type = "button";
  button.className = "button-secondary";
  button.textContent = "Copy questions";
  const result = textElement("p", "field-note", "");
  result.setAttribute("aria-live", "polite");
  button.addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(message);
      result.textContent =
        "Copied. Paste it into a text or email to the dealer.";
    } catch {
      result.textContent =
        "This browser wouldn't copy it. Select the message above and copy it yourself.";
    }
  });
  return [preview, button, result];
}

/** Compare's must-have rows: what each car has, and what's still to ask. */
function mustHaveRows(ordered: Listing[]): HTMLTableRowElement[] {
  if (mustHaves.length === 0) return [];
  const statuses = ordered.map((listing) =>
    mustHaveStatus(mustHaves, listing.features),
  );
  const most = Math.max(...statuses.map((status) => status.has.length));
  return [
    tableRow(
      "Must-haves",
      statuses.map((status) => ({
        text: mustHaveSummary(status),
        isBest:
          ordered.length > 1 &&
          most > 0 &&
          status.has.length === most &&
          statuses.some((other) => other.has.length < most),
      })),
    ),
    tableRow(
      "Ask the dealer",
      statuses.map((status) => ({
        text:
          status.ask.length > 0
            ? dealbreakersFirst(status.ask)
                .map((feature) => feature.label)
                .join(", ")
            : "Nothing, all answered",
        isBest: false,
      })),
    ),
  ];
}

document
  .querySelector<HTMLFormElement>("#feature-add-form")!
  .addEventListener("submit", (event) => {
    event.preventDefault();
    const result = addCustomFeature(
      mustHaves,
      featureInput.value,
      `mine-${Date.now().toString(36)}`,
    );
    if ("error" in result) {
      setText("#feature-error", result.error);
      featureInput.setAttribute("aria-invalid", "");
      return;
    }
    featureInput.removeAttribute("aria-invalid");
    featureInput.value = "";
    changeMustHaves(result.features);
  });
renderFeaturePicks();
renderDealbreakerList();

// ---------- Size & garage fit (Garage tab) ----------

const sizeBox = (id: string) =>
  document.querySelector<HTMLInputElement>(`#${id}`)!;

/** Fills the garage and car size boxes, and shows the fit if both are known. */
function fillGarage(listing: Listing): void {
  const feet = (inches: number | undefined) =>
    inches === undefined ? "" : String(Math.floor(inches / 12));
  const rest = (inches: number | undefined) =>
    inches === undefined ? "" : String(Math.round((inches % 12) * 10) / 10);
  sizeBox("garage-width-ft").value = feet(garage?.widthIn);
  sizeBox("garage-width-in").value = rest(garage?.widthIn);
  sizeBox("garage-depth-ft").value = feet(garage?.depthIn);
  sizeBox("garage-depth-in").value = rest(garage?.depthIn);
  sizeBox("car-length").value = listing.size
    ? String(listing.size.lengthIn)
    : "";
  sizeBox("car-width").value = listing.size ? String(listing.size.widthIn) : "";
  setText("#garage-error", "");
  setText("#car-size-error", "");
  renderGarageResult(listing);
}

function renderGarageResult(listing: Listing): void {
  const result = document.querySelector<HTMLDivElement>("#garage-result")!;
  if (!garage || !listing.size) {
    result.className = "garage-result";
    result.replaceChildren(
      textElement(
        "p",
        "quote-hint",
        !garage && !listing.size
          ? "Enter your garage and this car's size to see if it fits."
          : !garage
            ? "Enter your garage's size to see if this car fits."
            : "Enter this car's length and width to see if it fits.",
      ),
    );
    return;
  }
  const fit = garageFit(garage, listing.size);
  result.className = `garage-result is-${fit.verdict}`;
  const verdict = textElement(
    "p",
    "garage-verdict",
    fit.verdict === "fits"
      ? "✓ Fits in your garage"
      : fit.verdict === "tight"
        ? "⚠ Tight fit"
        : "✗ Doesn't fit",
  );
  const lines = document.createElement("ul");
  lines.className = "garage-lines";
  lines.append(
    textElement("li", "", `Length: ${fit.lengthText}`),
    textElement("li", "", `Doors: ${fit.doorText}`),
  );
  const pieces: HTMLElement[] = [verdict, lines];
  if (fit.measure.length > 0) {
    pieces.push(
      textElement("strong", "garage-measure-title", "Measure in person"),
    );
    const measure = document.createElement("ul");
    measure.className = "garage-measure";
    measure.append(...fit.measure.map((item) => textElement("li", "", item)));
    pieces.push(measure);
  }
  pieces.push(
    textElement(
      "p",
      "quote-note",
      `Your garage: ${feetAndInches(garage.widthIn)} wide × ${feetAndInches(garage.depthIn)} deep. Assumes the car is parked in the middle.`,
    ),
  );
  result.replaceChildren(...pieces);
}

document
  .querySelector<HTMLFormElement>("#garage-form")!
  .addEventListener("submit", (event) => {
    event.preventDefault();
    const parsed = parseGarage({
      widthFt: sizeBox("garage-width-ft").value,
      widthIn: sizeBox("garage-width-in").value,
      depthFt: sizeBox("garage-depth-ft").value,
      depthIn: sizeBox("garage-depth-in").value,
    });
    if ("errors" in parsed) {
      const { width, depth } = parsed.errors;
      setText(
        "#garage-error",
        [width && `Width: ${width}`, depth && `Depth: ${depth}`]
          .filter(Boolean)
          .join(" "),
      );
      return;
    }
    garage = parsed.garage;
    setText(
      "#garage-error",
      saveGarage(garage)
        ? ""
        : "This browser won't keep your garage after a refresh.",
    );
    renderListings();
    const listing = detailsListing();
    if (listing) renderGarageResult(listing);
  });

document
  .querySelector<HTMLFormElement>("#car-size-form")!
  .addEventListener("submit", (event) => {
    event.preventDefault();
    const listing = detailsListing();
    if (listing === undefined) return;
    const parsed = parseCarSize(
      sizeBox("car-length").value,
      sizeBox("car-width").value,
    );
    if ("errors" in parsed) {
      setText(
        "#car-size-error",
        [parsed.errors.length, parsed.errors.width].filter(Boolean).join(" "),
      );
      return;
    }
    const saved = saveCarChange(listing.with({ size: parsed.size }));
    setText(
      "#car-size-error",
      saved ? "" : "This browser won't keep the size after a refresh.",
    );
    renderGarageResult(detailsListing()!);
  });

// ----- VIN check (Checklist tab) -----

const vinInput = document.querySelector<HTMLInputElement>("#vin-input")!;
const vinButton = document.querySelector<HTMLButtonElement>("#vin-button")!;

/** What the last VIN check found for this car, and whether it matches the saved car. */
function renderVinResult(listing: Listing): void {
  const result = document.querySelector<HTMLDivElement>("#vin-result")!;
  const check = listing.vinCheck;
  if (document.activeElement !== vinInput) vinInput.value = check?.vin ?? "";
  if (!check) {
    result.replaceChildren();
    return;
  }
  const lines: HTMLElement[] = [
    textElement(
      "p",
      "vin-decoded",
      `${check.title}${check.trim ? ` · ${check.trim}` : ""}`,
    ),
    textElement(
      "p",
      "quote-note",
      `Checked with NHTSA ${formatShortDate(check.date)}.`,
    ),
  ];
  if (!vinMatches(check, listing))
    lines.push(
      textElement(
        "p",
        "vin-warning",
        `This VIN is for a ${check.title}, but this car is saved as a ${listing.title}. Check that it's the right VIN.`,
      ),
    );
  if (check.checkDigitWrong)
    lines.push(
      textElement(
        "p",
        "vin-warning",
        "This VIN's check digit doesn't add up, so a character may have been copied wrong.",
      ),
    );
  if (Object.keys(check.equipment).length === 0)
    lines.push(
      textElement(
        "p",
        "quote-note",
        "NHTSA didn't list any of the safety features CarPick checks for this model.",
      ),
    );
  result.replaceChildren(...lines);
}

/** Whether NHTSA's year and make agree with the saved car (model names often differ slightly). */
function vinMatches(check: VinCheck, listing: Listing): boolean {
  const decoded = check.title.toLowerCase();
  return (
    decoded.startsWith(String(listing.year)) &&
    decoded.includes(listing.make.trim().toLowerCase())
  );
}

document
  .querySelector<HTMLFormElement>("#vin-form")!
  .addEventListener("submit", async (event) => {
    event.preventDefault();
    const listing = detailsListing();
    if (listing === undefined || vinButton.disabled) return;
    const vin = normalizeVin(vinInput.value);
    vinInput.value = vin;
    const problem = vinError(vin);
    setText("#vin-error", problem ?? "");
    vinInput.toggleAttribute("aria-invalid", problem !== null);
    if (problem) return;
    vinButton.disabled = true;
    vinButton.textContent = "Checking…";
    let check: VinCheck;
    try {
      check = await checkVin(vin, todayString());
    } catch (error) {
      setText(
        "#vin-error",
        error instanceof Error && error.message.includes("couldn't read")
          ? "NHTSA couldn't read this VIN. Check it against the listing."
          : "Couldn't reach NHTSA. Try again in a moment.",
      );
      return;
    } finally {
      vinButton.disabled = false;
      vinButton.textContent = "Check";
    }
    const latest = detailsListing();
    if (latest === undefined) return;
    const before = mustHaveStatus(mustHaves, latest.features).has.length;
    // A VIN for a different car must not fill in this car's answers.
    const matches = vinMatches(check, latest);
    const updated = latest.with({
      vinCheck: check,
      ...(matches ? fillAnswers(latest, standardFeatures(check), "vin") : {}),
    });
    const saved = saveCarChange(updated);
    const filled =
      mustHaveStatus(mustHaves, updated.features).has.length - before;
    setText(
      "#vin-error",
      saved ? "" : "This browser won't keep the VIN check after a refresh.",
    );
    renderCarMustHaves(detailsListing()!);
    showToast(
      !matches
        ? `That VIN is for a ${check.title}, so nothing was filled in.`
        : filled > 0
          ? `NHTSA confirmed ${filled} of your must-haves as standard.`
          : "VIN checked. NHTSA didn't confirm any more of your must-haves.",
    );
  });

// ---------- Service: nearby dealers and saved shops ----------

const serviceDialog =
  document.querySelector<HTMLDialogElement>("#service-dialog")!;
const serviceCar = document.querySelector<HTMLSelectElement>("#service-car")!;
const serviceZip = document.querySelector<HTMLInputElement>("#service-zip")!;
const serviceRadius =
  document.querySelector<HTMLSelectElement>("#service-radius")!;
serviceRadius.value = String(loadServiceRadius());
/** Dealers found per make and home, so switching cars doesn't ask the map again. */
const dealerLookups = new Map<string, Promise<Dealer[]>>();

/** Keeps the user's home ZIP for Service and Getting it home; false if the browser won't. */
function rememberHome(location: CarLocation): boolean {
  serviceHome = location;
  try {
    localStorage.setItem(SERVICE_HOME_KEY, JSON.stringify(serviceHome));
    return true;
  } catch {
    return false;
  }
}

function loadServiceHome(): CarLocation | null {
  try {
    const saved: unknown = JSON.parse(
      localStorage.getItem(SERVICE_HOME_KEY) ?? "null",
    );
    return isCarLocation(saved) ? saved : null;
  } catch {
    return null;
  }
}

/** How far to look for dealers: the user's last pick, 15 miles at first. */
function loadServiceRadius(): number {
  try {
    const saved = Number(localStorage.getItem(SERVICE_RADIUS_KEY));
    return (SERVICE_RADII as readonly number[]).includes(saved)
      ? saved
      : DEFAULT_RADIUS_MILES;
  } catch {
    return DEFAULT_RADIUS_MILES;
  }
}

function serviceListing(): Listing | undefined {
  return listings.find((listing) => listing.id === serviceCar.value);
}

/** Opens the Service window on a car: the one asked for, or the first saved car. */
function openService(id?: string): void {
  if (listings.length === 0) {
    showToast("Save a car first, then CarPick can find places to service it.");
    return;
  }
  serviceCar.replaceChildren(
    ...listings.map((listing) => new Option(listing.title, listing.id)),
  );
  if (id && listings.some((listing) => listing.id === id))
    serviceCar.value = id;
  serviceZip.value = serviceHome?.label ?? "";
  setText("#service-zip-error", "");
  setText("#service-error", "");
  renderService();
  if (!serviceDialog.open) serviceDialog.showModal();
}

function renderService(): void {
  const listing = serviceListing();
  if (listing === undefined) return;
  renderSavedShops(listing);
  void renderDealers(listing);
}

function milesFromHome(lat: number, lon: number): string {
  if (serviceHome === null) return "";
  const miles = distanceMiles(serviceHome, { label: "", lat, lon });
  return `${miles < 10 ? miles.toFixed(1) : Math.round(miles)} mi away`;
}

/** A phone number as a link a phone can call; plain text if it has no digits. */
function phoneLink(phone: string): HTMLElement {
  const digits = phone.replace(/[^\d+]/g, "");
  if (digits.replace("+", "").length < 7) return textElement("span", "", phone);
  const link = document.createElement("a");
  link.href = `tel:${digits}`;
  link.textContent = phone;
  return link;
}

function renderSavedShops(listing: Listing): void {
  const list = document.querySelector<HTMLUListElement>("#saved-shops")!;
  const shops = listing.shops ?? [];
  if (shops.length === 0) {
    list.replaceChildren(
      textElement(
        "li",
        "checklist-empty",
        "None yet. Find dealers below and press Save on the ones you call.",
      ),
    );
    return;
  }
  list.replaceChildren(
    ...shops.map((shop) => {
      const item = document.createElement("li");
      item.className = `shop-item${shop.canWork ? " can-work" : ""}`;
      const head = document.createElement("div");
      head.className = "shop-head";
      head.append(textElement("strong", "", shop.name));
      const where = [shop.label, milesFromHome(shop.lat, shop.lon)]
        .filter(Boolean)
        .join(" · ");
      if (where) head.append(textElement("span", "shop-where", where));
      if (shop.phone) head.append(phoneLink(shop.phone));

      const confirm = document.createElement("label");
      confirm.className = "shop-confirm";
      const box = document.createElement("input");
      box.type = "checkbox";
      box.checked = shop.canWork;
      box.addEventListener("change", () =>
        changeShop(shop.id, { canWork: box.checked, date: todayString() }),
      );
      confirm.append(box, textElement("span", "", "Said they can work on it"));

      const note = document.createElement("textarea");
      note.className = "shop-note";
      note.rows = 2;
      note.maxLength = 300;
      note.placeholder = "Note, like who you talked to or what they quoted";
      note.value = shop.note;
      note.setAttribute("aria-label", `Note about ${shop.name}`);
      note.addEventListener("change", () => {
        const problem = noteError(note.value);
        if (problem) return setText("#service-error", problem);
        changeShop(shop.id, { note: note.value.trim(), date: todayString() });
      });

      const remove = document.createElement("button");
      remove.type = "button";
      remove.className = "checklist-remove";
      remove.textContent = "✕";
      remove.setAttribute("aria-label", `Remove ${shop.name}`);
      remove.addEventListener("click", () =>
        saveShops(shops.filter((s) => s.id !== shop.id)),
      );

      item.append(head, remove, confirm, note);
      if (shop.canWork || shop.note)
        item.append(
          textElement(
            "span",
            "quote-note",
            `Updated ${formatShortDate(shop.date)}`,
          ),
        );
      return item;
    }),
  );
}

function changeShop(id: string, change: Partial<Shop>): void {
  const listing = serviceListing();
  if (listing === undefined) return;
  saveShops(
    (listing.shops ?? []).map((shop) =>
      shop.id === id ? { ...shop, ...change } : shop,
    ),
  );
}

/** Saves the open car's shops and redraws the window and its card. */
function saveShops(shops: Shop[]): void {
  const listing = serviceListing();
  if (listing === undefined) return;
  const saved = saveCarChange(
    listing.with({ shops: shops.length > 0 ? shops : undefined }),
  );
  setText(
    "#service-error",
    saved ? "" : "This browser won't keep your shops after a refresh.",
  );
  renderSavedShops(serviceListing()!);
  void renderDealers(serviceListing()!);
}

async function renderDealers(listing: Listing): Promise<void> {
  const list = document.querySelector<HTMLUListElement>("#dealer-list")!;
  setText("#dealers-heading", `Nearby ${listing.make.trim()} dealers`);
  if (serviceHome === null) {
    list.replaceChildren();
    setText(
      "#dealers-status",
      "Enter your ZIP code above and press Find dealers.",
    );
    return;
  }
  const home = serviceHome;
  const miles = Number(serviceRadius.value) || DEFAULT_RADIUS_MILES;
  const key = `${listing.make.trim().toLowerCase()}|${home.label}|${miles}`;
  let lookup = dealerLookups.get(key);
  if (lookup === undefined) {
    // Dealers found in the last week are reused, since the map service limits how often we ask.
    const cached = cachedDealers(listing.make, home, miles);
    lookup = cached
      ? Promise.resolve(cached)
      : fetchDealers(listing.make, home, miles).then((found) => {
          cacheDealers(listing.make, home, miles, found);
          return found;
        });
    dealerLookups.set(key, lookup);
    // Let a failed lookup be tried again.
    lookup.catch(() => dealerLookups.delete(key));
  }
  setText(
    "#dealers-status",
    "Looking on the map… the free map service can take up to 30 seconds.",
  );
  list.replaceChildren();
  let dealers: Dealer[];
  try {
    dealers = await lookup;
  } catch (error) {
    if (serviceListing()?.id !== listing.id) return;
    setText(
      "#dealers-status",
      error instanceof MapBusyError ||
        (error instanceof Error && error.name === "TimeoutError")
        ? "The free map service is busy or slow right now. Wait a minute, then try again. Your saved shops above still work."
        : "Couldn't reach the map service. Check your connection, then try again.",
    );
    const retry = document.createElement("button");
    retry.type = "button";
    retry.className = "button-secondary";
    retry.textContent = "Try again";
    retry.addEventListener("click", () => void renderDealers(listing));
    const item = document.createElement("li");
    item.append(retry);
    list.replaceChildren(item);
    return;
  }
  // The user may have picked another car while the map answered.
  const current = serviceListing();
  if (current === undefined || current.id !== listing.id) return;
  setText(
    "#dealers-status",
    dealers.length === 0
      ? `The map has no ${listing.make.trim()} dealers within ${miles} miles of ${home.label}. Try a wider distance.`
      : `Within ${miles} miles of ${home.label}, closest first.`,
  );
  const savedIds = new Set((current.shops ?? []).map((shop) => shop.id));
  list.replaceChildren(
    ...dealers.map((dealer) => {
      const item = document.createElement("li");
      item.className = "shop-item";
      const head = document.createElement("div");
      head.className = "shop-head";
      head.append(textElement("strong", "", dealer.name));
      head.append(
        textElement(
          "span",
          "shop-where",
          [
            dealer.city,
            `${dealer.miles < 10 ? dealer.miles.toFixed(1) : Math.round(dealer.miles)} mi away`,
          ]
            .filter(Boolean)
            .join(" · "),
        ),
      );
      if (dealer.phone) head.append(phoneLink(dealer.phone));
      const save = document.createElement("button");
      save.type = "button";
      save.className = "button-secondary shop-save";
      const already = savedIds.has(dealer.mapId);
      save.textContent = already ? "Saved ✓" : "Save";
      save.disabled = already;
      save.setAttribute(
        "aria-label",
        already
          ? `${dealer.name} is saved`
          : `Save ${dealer.name} for this car`,
      );
      save.addEventListener("click", () => {
        const shops = current.shops ?? [];
        if (shops.length >= MAX_SHOPS)
          return setText("#service-error", `Up to ${MAX_SHOPS} shops per car.`);
        saveShops([...shops, shopFromDealer(dealer, todayString())]);
      });
      item.append(head, save);
      return item;
    }),
  );
}

serviceRadius.addEventListener("change", () => {
  try {
    localStorage.setItem(SERVICE_RADIUS_KEY, serviceRadius.value);
  } catch {
    // Not remembering it just means 15 miles next time.
  }
  const listing = serviceListing();
  if (listing) void renderDealers(listing);
});

serviceCar.addEventListener("change", () => {
  setText("#service-error", "");
  renderService();
});

document
  .querySelector<HTMLFormElement>("#service-home-form")!
  .addEventListener("submit", async (event) => {
    event.preventDefault();
    const zip = serviceZip.value.trim();
    const problem = isZipCode(zip)
      ? null
      : "Enter your 5-digit ZIP code, like 47901.";
    if (problem) return setText("#service-zip-error", problem);
    const resolved = await resolveLocation(zip, serviceHome ?? undefined);
    if ("error" in resolved)
      return setText("#service-zip-error", resolved.error);
    setText("#service-zip-error", "");
    // The ZIP was checked above, so it's never blank and always has a location.
    if (resolved.location && !rememberHome(resolved.location))
      setText(
        "#service-zip-error",
        "This browser won't keep the ZIP after a refresh.",
      );
    renderListings();
    renderService();
  });

document
  .querySelector<HTMLButtonElement>("#nav-service-button")!
  .addEventListener("click", () => openService());
document
  .querySelector<HTMLButtonElement>("#close-service-button")!
  .addEventListener("click", () => serviceDialog.close());
serviceDialog.addEventListener("click", (event) => {
  if (event.target === serviceDialog) serviceDialog.close();
});

// ---------- Car tools menu (top bar) ----------

const carToolsButton =
  document.querySelector<HTMLButtonElement>("#car-tools-button")!;
const carToolsMenu = document.querySelector<HTMLDivElement>("#car-tools-menu")!;
const carToolsItems = [
  ...carToolsMenu.querySelectorAll<HTMLButtonElement>("[role=menuitem]"),
];

function setCarToolsOpen(open: boolean, focusFirst = false): void {
  carToolsMenu.hidden = !open;
  carToolsButton.setAttribute("aria-expanded", String(open));
  if (open && focusFirst) carToolsItems[0].focus();
}

/** Read from the button, since TypeScript types `hidden` as string or boolean. */
const carToolsOpen = () =>
  carToolsButton.getAttribute("aria-expanded") === "true";

carToolsButton.addEventListener("click", () =>
  setCarToolsOpen(!carToolsOpen(), false),
);
carToolsButton.addEventListener("keydown", (event) => {
  if (event.key === "ArrowDown") {
    event.preventDefault();
    setCarToolsOpen(true, true);
  }
});
// Picking a tool opens its window (each has its own click handler) and closes the menu.
for (const item of carToolsItems)
  item.addEventListener("click", () => setCarToolsOpen(false));
carToolsMenu.addEventListener("keydown", (event) => {
  const index = carToolsItems.indexOf(
    document.activeElement as HTMLButtonElement,
  );
  if (event.key === "Escape") {
    setCarToolsOpen(false);
    carToolsButton.focus();
  } else if (event.key === "ArrowDown" || event.key === "ArrowUp") {
    event.preventDefault();
    const step = event.key === "ArrowDown" ? 1 : -1;
    const next = (index + step + carToolsItems.length) % carToolsItems.length;
    carToolsItems[next].focus();
  } else if (event.key === "Tab") setCarToolsOpen(false);
});
// A click anywhere else closes it.
document.addEventListener("click", (event) => {
  if (
    !carToolsMenu.hidden &&
    !(
      event.target instanceof Node &&
      carToolsButton.parentElement!.contains(event.target)
    )
  )
    setCarToolsOpen(false);
});

/** The lookups that keep saved cars up to date, run once the cars are loaded. */
function refreshSavedCars(): void {
  // Cars saved before photos were looked up, or added by hand, get one now.
  void addMissingPhotos();
  // Each car's price and mileage scores come from real listings near it.
  void addMarketScores();
  // Must-haves a car's own listing or VIN confirm get filled in.
  void addConfirmedFeatures();
  // Price alerts check each car's dealer listing every time CarPick opens.
  void checkDealerPrices();
}

// ---------- Accounts ----------

const LOGIN_HASH = "#login";
/** CarPick's Firebase project from .env, or null until it's set up there. */
const firebase = firebaseSettings(import.meta.env);
/** The "Continue with…" buttons switched on in .env (each only once it's been tested). */
const providers = signInProviders(import.meta.env);
/** Firebase, once loaded (it loads after the page, so CarPick never waits for it). */
let accounts: Accounts | null = null;
/** The account whose copy this page shows, or null as a guest. */
const signedInHere = firebase ? accountInUse(localStorage) : null;
/** True once Firebase has said whether someone is signed in. */
let accountKnown = firebase === null;
/** How often a signed-in browser saves new changes to the account. */
const SYNC_EVERY_MS = 2000;

// ---------- Login page ----------

const loginPage = document.querySelector<HTMLElement>("#login-page")!;
const loginForm = document.querySelector<HTMLFormElement>("#login-form")!;
const loginEmail = document.querySelector<HTMLInputElement>("#login-email")!;
const loginPassword =
  document.querySelector<HTMLInputElement>("#login-password")!;
const loginSubmit = document.querySelector<HTMLButtonElement>("#login-submit")!;
/** Log in, or Sign up for a new account. */
let loginMode: "login" | "signup" = "login";

/** Shows Log in or Sign up, or the setup note when Firebase isn't set up yet. */
function renderLoginPage(): void {
  document.querySelector<HTMLElement>("#login-setup")!.hidden =
    firebase !== null;
  document.querySelector<HTMLElement>("#login-main")!.hidden =
    firebase === null || !accountKnown;
  setText(
    "#login-heading",
    firebase === null
      ? "Accounts are coming"
      : !accountKnown
        ? "Checking your account…"
        : loginMode === "login"
          ? "Log in to CarPick"
          : "Create your CarPick account",
  );
  const signingUp = loginMode === "signup";
  document
    .querySelector("#login-tab")!
    .setAttribute("aria-pressed", String(!signingUp));
  document
    .querySelector("#signup-tab")!
    .setAttribute("aria-pressed", String(signingUp));
  loginSubmit.textContent = signingUp ? "Sign up" : "Log in";
  loginPassword.autocomplete = signingUp ? "new-password" : "current-password";
  document.querySelector<HTMLElement>("#login-password-note")!.hidden =
    !signingUp;
  document.querySelector<HTMLElement>("#forgot-password")!.hidden = signingUp;
  document.querySelector<HTMLElement>("#google-login")!.hidden =
    !providers.google;
  document.querySelector<HTMLElement>("#apple-login")!.hidden =
    !providers.apple;
  document.querySelector<HTMLElement>(".login-or")!.hidden =
    !providers.google && !providers.apple;
}

for (const [id, mode] of [
  ["#login-tab", "login"],
  ["#signup-tab", "signup"],
] as const)
  document.querySelector(id)!.addEventListener("click", () => {
    loginMode = mode;
    setText("#login-error", "");
    setText("#login-status", "");
    renderLoginPage();
    loginEmail.focus();
  });

/** Turns the login page's buttons off while something is happening. */
function setLoginBusy(busy: boolean, doing = ""): void {
  for (const button of loginPage.querySelectorAll("button"))
    button.disabled = busy;
  setText("#login-status", doing);
}

/** Runs a sign-in and shows why it failed; on success the account change takes over. */
async function trySignIn(
  run: () => Promise<{ ok: boolean; error?: string }>,
  doing: string,
): Promise<void> {
  setText("#login-error", "");
  setLoginBusy(true, doing);
  const result = await run();
  if (!result.ok) {
    setLoginBusy(false);
    setText("#login-error", result.error ?? "");
  }
}

loginForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const connected = accounts;
  if (!connected) return;
  const email = loginEmail.value.trim();
  const password = loginPassword.value;
  if (email === "" || password === "") {
    setText("#login-error", "Enter your email and a password.");
    return;
  }
  void trySignIn(
    () =>
      loginMode === "signup"
        ? connected.signUp(email, password)
        : connected.logIn(email, password),
    loginMode === "signup" ? "Creating your account…" : "Logging in…",
  );
});

document.querySelector("#forgot-password")!.addEventListener("click", () => {
  const connected = accounts;
  if (!connected) return;
  const email = loginEmail.value.trim();
  if (email === "") {
    setText(
      "#login-error",
      "Enter your email first, then press Forgot password.",
    );
    loginEmail.focus();
    return;
  }
  void (async () => {
    setText("#login-error", "");
    setLoginBusy(true, "Sending…");
    const result = await connected.resetPassword(email);
    setLoginBusy(false);
    if (result.ok)
      setText(
        "#login-status",
        `Sent a link to reset your password to ${email}.`,
      );
    else setText("#login-error", result.error);
  })();
});

document.querySelector("#google-login")!.addEventListener("click", () => {
  if (accounts) void trySignIn(accounts.withGoogle, "Opening Google…");
});
document.querySelector("#apple-login")!.addEventListener("click", () => {
  if (accounts) void trySignIn(accounts.withApple, "Opening Apple…");
});

// ---------- Bringing guest progress into an account ----------

const bringDialog = document.querySelector<HTMLDialogElement>("#bring-dialog")!;

/** "2 cars and 1 saved search", from what a guest saved. */
function progressSummary(guest: Snapshot): string {
  const { cars, searches } = progressCounts(guest);
  const parts = [
    cars > 0 ? `${cars} ${cars === 1 ? "car" : "cars"}` : "",
    searches > 0
      ? `${searches} saved ${searches === 1 ? "search" : "searches"}`
      : "",
  ].filter((part) => part !== "");
  return parts.join(" and ");
}

/** Asks whether to bring the guest's progress over; true for Bring it over. */
function askBringGuest(guest: Snapshot): Promise<boolean> {
  setText(
    "#bring-summary",
    `As a guest in this browser you saved ${progressSummary(guest)}, with their notes and your settings.`,
  );
  bringDialog.showModal();
  return new Promise((resolve) => {
    const choose = (bring: boolean) => {
      bringDialog.close();
      resolve(bring);
    };
    document
      .querySelector("#bring-yes")!
      .addEventListener("click", () => choose(true), { once: true });
    document
      .querySelector("#bring-no")!
      .addEventListener("click", () => choose(false), { once: true });
  });
}
// Escape would leave the question unanswered, so it needs a button.
bringDialog.addEventListener("cancel", (event) => event.preventDefault());

/** A fresh log in on this browser: loads the account, asks about guest progress, switches. */
async function logInHere(connected: Accounts, user: SignedIn): Promise<void> {
  setLoginBusy(true, "Loading your account…");
  let cloud: CloudCopy | null;
  try {
    cloud = await connected.loadCopy(user.uid);
  } catch {
    await connected.signOut();
    setLoginBusy(false);
    setText(
      "#login-error",
      "Couldn't load your account. Check your internet and try again.",
    );
    return;
  }
  const guest = readSnapshot(localStorage);
  const bringGuest = shouldOfferGuest(localStorage, user.uid, guest)
    ? await askBringGuest(guest)
    : false;
  switchAndReload({ kind: "account", uid: user.uid, cloud, bringGuest });
}

// ---------- Account menu and syncing ----------

const loginButton = document.querySelector<HTMLAnchorElement>("#login-button")!;
const accountWrap = document.querySelector<HTMLElement>("#account-wrap")!;
const accountButton =
  document.querySelector<HTMLButtonElement>("#account-button")!;
const accountMenu = document.querySelector<HTMLElement>("#account-menu")!;

/** Log in as a guest, or the account button while signed in. */
function renderAccountCorner(email: string | null): void {
  loginButton.hidden = signedInHere !== null;
  accountWrap.hidden = signedInHere === null;
  if (email !== null) {
    setText("#account-email", email);
    setText("#account-initial", email.charAt(0).toUpperCase());
    accountButton.setAttribute("aria-label", `Account: ${email}`);
  }
}

function setAccountMenuOpen(open: boolean): void {
  accountMenu.hidden = !open;
  accountButton.setAttribute("aria-expanded", String(open));
  if (open) document.querySelector<HTMLElement>("#sign-out-button")!.focus();
}

accountButton.addEventListener("click", () =>
  setAccountMenuOpen(accountButton.getAttribute("aria-expanded") !== "true"),
);
accountMenu.addEventListener("keydown", (event) => {
  if (event.key === "Escape") {
    setAccountMenuOpen(false);
    accountButton.focus();
  }
});
document.addEventListener("click", (event) => {
  if (
    !accountMenu.hidden &&
    !(event.target instanceof Node && accountWrap.contains(event.target))
  )
    setAccountMenuOpen(false);
});

/** "Synced 3:41 PM", or what's wrong. */
function showSyncStatus(text: string): void {
  setText("#account-sync", text);
}
function syncedText(at: number): string {
  return at > 0
    ? `Synced ${new Date(at).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}`
    : "Not synced yet";
}

/** True while a save to the account is on its way, so two never overlap. */
let uploading = false;

/** Saves this browser's new changes to the account; false if it couldn't. */
async function uploadChanges(
  connected: Accounts,
  uid: string,
): Promise<boolean> {
  const changes = unsavedChanges(localStorage);
  if (changes === null) return true;
  if (uploading) return false;
  uploading = true;
  try {
    const at = await connected.saveCopy(uid, changes);
    markSynced(localStorage, changes, at);
    showSyncStatus(syncedText(at));
    return true;
  } catch {
    showSyncStatus("Couldn't sync. Trying again…");
    return false;
  } finally {
    uploading = false;
  }
}

/** True when the cloud has a newer copy than this browser, and this browser changed nothing. */
function cloudIsNewer(cloud: CloudCopy | null): cloud is CloudCopy {
  return syncOnOpen(localStorage, cloud) === "download";
}

/** Keeps a signed-in browser and its account in step. */
async function syncAccount(connected: Accounts, uid: string): Promise<void> {
  showSyncStatus("Syncing…");
  try {
    const cloud = await connected.loadCopy(uid);
    // Another device saved newer changes: load them.
    if (cloudIsNewer(cloud)) {
      switchAndReload({ kind: "download", uid, cloud });
      return;
    }
    if (await uploadChanges(connected, uid))
      showSyncStatus(syncedText(syncedAt(localStorage)));
  } catch {
    showSyncStatus("Offline. Changes will sync when you're back online.");
  }
  // From now on, each change is saved to the account a moment later.
  setInterval(() => void uploadChanges(connected, uid), SYNC_EVERY_MS);
  // Coming back to CarPick: offer changes made on another device meanwhile.
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState !== "visible") return;
    void connected
      .loadCopy(uid)
      .then((cloud) => {
        if (cloudIsNewer(cloud))
          showToast(
            "Your account changed on another device.",
            {
              label: "Refresh",
              run: () => switchAndReload({ kind: "download", uid, cloud }),
            },
            TOAST_MS * 3,
          );
      })
      .catch(() => {
        // Offline; the next refresh checks again.
      });
  });
}

document.querySelector("#sign-out-button")!.addEventListener("click", () => {
  const connected = accounts;
  if (!connected || signedInHere === null) return;
  setAccountMenuOpen(false);
  void (async () => {
    showSyncStatus("Saving your last changes…");
    if (await uploadChanges(connected, signedInHere)) {
      await connected.signOut();
      return;
    }
    showToast(
      "Couldn't save your latest changes to your account. Signing out now would lose them on other devices.",
      { label: "Sign out anyway", run: () => void connected.signOut() },
      TOAST_MS * 3,
    );
  })();
});

/** Calls back as people sign in and out (here, or in another tab). */
function watchAccount(connected: Accounts): void {
  connected.onChange((user) => {
    accountKnown = true;
    if (user === null) {
      // Signed out: back to just this browser's guest progress.
      if (signedInHere !== null) switchAndReload({ kind: "guest" });
      else if (location.hash === LOGIN_HASH) renderLoginPage();
      return;
    }
    if (user.uid === signedInHere) {
      renderAccountCorner(user.email);
      void syncAccount(connected, user.uid);
    } else void logInHere(connected, user);
  });
}

renderAccountCorner(null);
// Firebase loads on its own after the page appears, then says who's signed in.
if (firebase)
  void import("./account").then(({ connectAccounts }) => {
    accounts = connectAccounts(
      firebase,
      import.meta.env.VITE_FIREBASE_EMULATORS === "true",
    );
    watchAccount(accounts);
  });

// Draw the first page last, once every part of the page above is set up.
showPage();
refreshSavedCars();

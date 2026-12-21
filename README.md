# CarPick

CarPick helps you decide which used car to buy. Find real dealer listings near you, save the
cars you're considering, compare them side by side, and see what each one will really cost
once dealer fees, loan terms and urgent repairs are added.

**Live site: <https://carpick-app.pages.dev>**

![Shortlist with a 2023 BMW 330i xDrive and a 2023 BMW X5 xDrive40i, each with a photo, price, mileage and deal score](docs/screenshots/shortlist.jpg)

## Try it

No account or setup is needed. Press **Add a car**, pick a make, model and ZIP code under
**Find it at a dealer**, and press **Use this car** on a listing to save it. Save two or
three, tick **Add to compare** on each, and press **Compare**. Log in with email or Google to
keep your shortlist in sync across devices.

## What it does

- **Find cars at nearby dealers:** search used listings by make, model, ZIP code and
  distance, with price, mileage, dealer, photo and a link to the dealer's page. One click
  fills in the form.
- **Market scores:** each saved car's price and mileage are rated 1 to 10 against the nearest
  100 similar dealer listings, with a "why?" that shows the comparison.
- **Price vs miles chart:** the car plotted against similar listings nearby, highlighting the
  ones that cost less and have fewer miles. Each dot opens that dealer's listing.
- **Compare:** a side-by-side table with the best value in each row highlighted, a deal
  score from your own priorities, and what paying more for a newer car actually buys.
- **True cost:** dealer quotes (out-the-door price and loan), mechanic inspections with
  urgent repairs added to the total, warranty, fuel and garage fit.
- **Real car data:** crash-test ratings, recalls and VIN decoding from NHTSA, specs and MPG
  from fueleconomy.gov, and a map of your saved cars.
- **Price alerts:** set a target price and CarPick checks the dealer's listing at most once a
  day.
- **Accounts or none:** use it as a guest with everything kept in the browser, or sign in
  with email or Google to sync across devices. Light and dark themes.

| Add a car: search nearby dealers                                                | What paying more actually buys                                                                             |
| ------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------- |
| ![The Add a car page with a dealer search form](docs/screenshots/add-a-car.jpg) | ![The best deal for you, and what the X5's extra $13,100 buys over the 330i](docs/screenshots/upgrade.jpg) |

![Side-by-side comparison of the 330i and X5, with the best value in each row highlighted](docs/screenshots/compare.jpg)

_Screenshots use two example cars entered by hand (a 2023 BMW 330i xDrive and a 2023 BMW X5
xDrive40i; prices and mileage are examples). No dealer listings or Visor data are pictured,
because Visor's data may only be shown inside the app. Car photos from Wikimedia Commons, shown
cropped to the card: [BMW X5](https://commons.wikimedia.org/wiki/File:2020_BMW_X5_xDrive_40i,_front_left.jpg)
by Mr.choppers, [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/);
[BMW 330i](<https://commons.wikimedia.org/wiki/File:BMW_330i_(G20)_Washington_DC_Metro_Area,_USA_(2).jpg>)
by OWS Photography, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). The shortlist
screenshot that contains them is shared under
[CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/)._

## How it works

```
Browser (TypeScript, no framework)
 ├─ NHTSA, fueleconomy.gov, OpenStreetMap ......... free public APIs, called directly
 ├─ Firebase Auth + Firestore ...................... accounts; rules allow only your own document
 └─ /api/* ─► Cloudflare Pages Function ─► Visor    dealer data; the API key stays on the server
```

- **Frontend:** TypeScript and Vite with no UI framework. Each feature is a small module of
  pure functions (scoring, quotes, inspections, warranty, garage fit) with its own tests;
  `main.ts` is the one place that touches the page. Cars are immutable `Listing` objects, and
  every saved field is checked when it's loaded, so edited storage can't break the page.
- **Backend:** a Cloudflare Pages Function (`functions/api/`) holds the Visor key as a
  secret. It serves only CarPick's own pages, limits each visitor, validates every query, and
  returns only the fields the page shows. Every listing search costs money, so each feature
  uses one request where it can, results are saved with the car, and nothing is fetched in
  the background.
- **Swappable data source:** the Visor and auto.dev backends return the same shapes, so the
  page doesn't know which one answered. One setting switches between them.
- **Accounts:** Firebase Authentication (email and Google) with Firestore security rules that
  let each account read and write only its own document. A guest's shortlist is kept aside
  when they sign in and comes back when they sign out.
- **Security:** no secrets in the repository or the page, no `innerHTML`, security headers on
  every response, and `noindex` on the API. Details in [SECURITY.md](SECURITY.md).

## Testing

- About 440 Vitest unit tests across 54 test files: scoring, filters, form validation, cost
  math, saving and loading, and the backend with a fake `fetch` (including that the API key
  never appears in a URL or a response).
- Firestore security rules and sign-in tested on the Firebase emulators, including that one
  account can't read or overwrite another's.
- Every push runs the tests, Prettier and strict type-checks on GitHub Actions. Cloudflare
  runs the tests again before each deploy, so a failing test keeps the live site as it was.

## Run it from the source

Requires [Node.js](https://nodejs.org/) 22.12 or newer.

```sh
npm install
npm run dev          # http://localhost:5173
npm test
npm run build        # type-check and build into dist/
npm run test:rules   # Firestore rules on the emulators (needs Java)
```

Optional settings go in `.env` (start from `.env.example`): an auto.dev or Visor key for the
dealer features, and Firebase's web settings for accounts. Everything else works without
them. See [docs/setup.md](docs/setup.md), [docs/accounts.md](docs/accounts.md),
[docs/architecture.md](docs/architecture.md) and [docs/deploying.md](docs/deploying.md).

## Built with

TypeScript, Vite, Firebase Authentication and Cloud Firestore, Cloudflare Pages and Pages
Functions, Leaflet and OpenStreetMap, the NHTSA, fueleconomy.gov, Visor and auto.dev APIs,
Vitest, the Firebase emulators, Prettier and GitHub Actions.

## How it was built

I built CarPick by directing [Claude Code](https://claude.com/claude-code), Anthropic's AI
coding agent, which wrote the code and tests. My role was the product and engineering
judgment: I designed the app around my own car search, wrote the specification for each
feature, including what it had to do and how we would know it worked, made the product and
security decisions (such as choosing a dealer-data API by its terms, coverage and cost, and
keeping the hosted site free), tried features in the running app and reported what I saw,
and worked through problems with Claude when results didn't match. `PLAN.md` records those
decisions, problems and fixes.

## Credits and license

Dealer listings from [Visor](https://visor.vin). Data from [NHTSA](https://www.nhtsa.gov/) and
[fueleconomy.gov](https://www.fueleconomy.gov/). Maps by [Leaflet](https://leafletjs.com/),
data © [OpenStreetMap](https://www.openstreetmap.org/copyright) contributors.

Copyright © 2026 Pranay Varanasi. All rights reserved.

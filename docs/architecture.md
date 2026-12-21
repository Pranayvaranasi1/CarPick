# How CarPick is built

CarPick is a single-page web app written in TypeScript with no UI framework, built with Vite.

## Layout

```
index.html          the page: every screen and dialog, shown and hidden by main.ts
src/main.ts         wires the page to the logic: events, rendering, saving
src/*.ts            the logic, one module per feature, each with its own tests
src/style.css       all styling, light and dark themes
server/visor.ts     the backend for Visor: checks requests, calls Visor, returns only what the page needs
server/autodev.ts   the same for auto.dev (local development), with the shared scoring and chart math
server/visorApi.ts  routes /api/* to Visor, limits each visitor, marks answers no-store and noindex
functions/api/      the Cloudflare Pages Function that runs visorApi.ts on the hosted site
vite.config.ts      runs the same backend inside the Vite dev server under /api/*
firestore.rules     who can read and write account data
```

Most features are a small module of pure functions (for example `quote.ts`, `inspection.ts`,
`warranty.ts`, `garageFit.ts`, `localDeals.ts`) that take plain data and return results. That
keeps them easy to test without a browser. `main.ts` is the one place that touches the page.

## Data

- **Cars** are immutable `Listing` objects (`listing.ts`). A change makes a new one with
  `listing.with({...})`.
- **Saving:** the shortlist, saved searches and settings are kept in localStorage.
  `listingStore.ts` checks every saved field with an `is…` guard when loading, so hand-edited
  or outdated storage can't break the page: a bad field is dropped, not trusted.
- **Accounts:** when someone signs in, `syncRules.ts` copies those same browser keys to their
  Firestore document (`users/{uid}`, through the lightweight `firebase/firestore/lite` SDK)
  and keeps the guest's progress aside until they sign out. See [accounts.md](accounts.md).

## Outside data

| Source                                                                                                        | Used for                                                               | Called from       |
| ------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------- | ----------------- |
| [NHTSA vPIC](https://vpic.nhtsa.dot.gov/api/)                                                                 | makes, models, VIN decoding                                            | the browser       |
| [NHTSA ratings and recalls](https://api.nhtsa.gov/)                                                           | crash-test ratings, recalls                                            | the browser       |
| [fueleconomy.gov](https://www.fueleconomy.gov/feg/ws/)                                                        | specs, MPG, model-year changes                                         | the browser       |
| [OpenStreetMap](https://www.openstreetmap.org/copyright) tiles, [Nominatim](https://nominatim.org/), Overpass | the map, turning a city or ZIP into a spot, nearby dealers for service | the browser       |
| [Visor](https://visor.vin/api) (hosted site), [auto.dev](https://auto.dev) (local option)                     | dealer listings, photos, market scores, the price vs miles chart       | CarPick's backend |

The free public APIs need no key, so the browser calls them directly. Dealer data needs a key,
so the page calls CarPick's own `/api/*` routes and the backend calls Visor (or auto.dev
locally). Both return the same shapes, so the page doesn't know which one answered. The key
stays on the server, each request's make, model, ZIP and distance are checked before anything
is sent, and only the fields the page shows come back.

## Testing

- **Unit tests** (Vitest): about 440 tests, one test file per module, run with `npm test` and
  before every deploy. They cover what a user would notice: scoring, filters, form
  validation, cost math, distances, and that saved data survives a reload.
- **Security rules tests:** `npm run test:rules` runs Firestore's rules and sign-in on the
  local emulators and checks that one account can't read or overwrite another's.
- **The backend** is tested with a fake `fetch`, including that the API key never appears in
  a URL or a response, that the Function refuses other sites and over-limit visitors, and
  what the page says when the credit runs out.

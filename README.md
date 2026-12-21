# CarPick

CarPick helps you decide which used car to buy. Save the cars you're considering, compare them
side by side, and see what each one will really cost once dealer fees, loan terms and urgent
repairs are added. It's for anyone shopping for a used car who is tired of juggling listings,
quotes and notes across browser tabs.

<!-- Screenshot -->

## Try it

**Live site: <https://carpick-app.pages.dev>**

No account or setup is needed: add two or three cars, tick **Add to compare** on each, and
press **Compare**. Log in with email or Google to keep your shortlist in sync across devices.
Live dealer listings (and the scores and chart built on them) are coming soon to the live site;
they already work when you run CarPick locally with an auto.dev key.

## What it does

- **Compare:** side-by-side table with the best value in each row highlighted, a shortlist
  score from your own priorities, and what paying more for a newer car actually buys
- **Real car data:** crash-test ratings, recalls and VIN decoding from NHTSA; specs and MPG
  from fueleconomy.gov; a map of your saved cars
- **True cost:** dealer quotes (out-the-door price and loan), mechanic inspections with urgent
  repairs added to the total, warranty, fuel and garage fit
- **Accounts:** use it as a guest with everything saved in the browser. With Firebase
  configured, sign in with email or Google to sync your shortlist across devices.

**With the local backend and an [auto.dev](https://auto.dev) key**, CarPick also shows real
dealer listings, market scores (price and mileage rated 1–10 against similar listings) and a
price vs miles chart. These run only with `npm run dev`, because the key stays on the server.

## Run it from the source

Requires [Node.js](https://nodejs.org/) 22.12 or newer.

```sh
npm install
npm run dev    # http://localhost:5173
npm test
```

Optional settings go in `.env` (start from `.env.example`): an auto.dev key for the dealer
features, and Firebase's web settings for accounts. See [docs/setup.md](docs/setup.md),
[docs/accounts.md](docs/accounts.md), and [docs/deploying.md](docs/deploying.md) for hosting
on Cloudflare Pages.

## Built with

- TypeScript and Vite, with no UI framework
- Firebase Authentication and Cloud Firestore, with per-account security rules
- A small server-side proxy that keeps the auto.dev API key out of the browser
- Leaflet and OpenStreetMap
- NHTSA, fueleconomy.gov and auto.dev APIs
- Vitest (about 400 tests) and the Firebase emulators for security-rules tests
- Cloudflare Pages for hosting, and GitHub Actions for checks on every push

Details in [docs/architecture.md](docs/architecture.md). How accounts and data are protected:
[SECURITY.md](SECURITY.md).

## How it was built

I built CarPick by directing [Claude Code](https://claude.com/claude-code), Anthropic's AI
coding agent, which wrote the code and tests. My role was the product and engineering
judgment: I designed the app around my own car search, wrote the specification for each
feature, including what it had to do and how we would know it worked, made the product and
security decisions, tried features in the running app and reported what I saw, and worked
through problems with Claude when results didn't match. `PLAN.md` records those decisions,
problems and fixes.

## Credits and license

Data from [NHTSA](https://www.nhtsa.gov/), [fueleconomy.gov](https://www.fueleconomy.gov/) and
[auto.dev](https://auto.dev). Maps by [Leaflet](https://leafletjs.com/), data ©
[OpenStreetMap](https://www.openstreetmap.org/copyright) contributors.

Copyright © 2026 Pranay Varanasi. All rights reserved.

# Security

## Reporting a problem

If you find a security problem in CarPick, please email **carpick-support@googlegroups.com**
rather than opening a public issue. Say what you found and how to reproduce it.

## What CarPick keeps, and where

- **Guests:** the shortlist, notes, saved searches and settings stay in that browser's
  localStorage. The shortlist itself is never sent to CarPick's server.
- **Signed-in users:** the same data is copied to one Firestore document, `users/{uid}`.
  Firebase Authentication handles passwords; CarPick never sees or stores them.
- **Outside services** get only what each lookup needs: NHTSA and fueleconomy.gov get a year,
  make, model or VIN; OpenStreetMap's Nominatim and Overpass get a ZIP code or a map area.
  OpenStreetMap serves the map tiles and Google Fonts the Roboto font, as for any website.
- **Dealer data:** a dealer search, a photo lookup or a market score sends CarPick's own
  `/api` route a make, model, year, ZIP code and, for scores, the car's price and miles. That
  route passes them to Visor. Nothing is logged or stored on the server.

## What protects it

- **Firestore rules** (`firestore.rules`): a signed-in account can read and write only its own
  `users/{uid}` document, and everything else is denied. `npm run test:rules` checks this on
  Firebase's emulators, including that one account can't read or overwrite another's.
- **Authorized domains** in Firebase Authentication limit which sites can sign people in.
- **The Firebase web settings are public by design.** The four `VITE_FIREBASE_*` values are in
  every visitor's page; the rules and Authorized domains are what protect accounts, not
  hiding them.
- **No secrets in the repository or the site.** `.env` is git-ignored and was never committed.
  The server-side keys (Visor's, and auto.dev's for local development) are read only by
  CarPick's backend: on the hosted site the `VISOR_API_KEY` secret is used by the Cloudflare
  Pages Function in `functions/api/`, and locally by `vite.config.ts`. They never reach the
  browser, a URL or a response; tests check this. The full Git history was checked for keys
  and secret files before release.
- **The `/api` routes only serve CarPick's own pages** (`Sec-Fetch-Site` or `Referer`), allow
  each visitor 40 requests in 10 minutes, check every make, model, ZIP and distance before
  anything is sent, and answer `no-store` and `noindex`. With no card saved and auto top-up
  off, Visor can't charge anything: when the free credit runs out, dealer features say so and
  pause.
- **Untrusted text is never parsed as HTML.** The page is built with `textContent` and DOM
  calls; there is no `innerHTML`. Links that come from saved or synced data must start with
  `https://`.
- **Saved data is checked when it's loaded.** Every field of a saved car goes through an `is…`
  guard (`listing.ts`), so edited localStorage or a hand-edited Firestore document can't break
  the page.
- **Response headers** (`public/_headers`, Cloudflare Pages): `X-Content-Type-Options`,
  `Referrer-Policy`, `X-Frame-Options: DENY` and a `Permissions-Policy` that turns off the
  camera, microphone, location and payment features.
- **Dependencies:** `npm audit --omit=dev` reports no known vulnerabilities in the packages the
  site ships. The remaining advisories are moderate ones inside `firebase-tools`, the
  development-only emulator CLI, which never runs on the site.

## Known limits

- There is no Content-Security-Policy yet. One has to be tested against Firebase sign-in and
  the map before it's turned on.
- The rules check who writes an account's document, not its shape. A signed-in user can put
  anything into their own document (Firestore caps a document at 1 MiB), which affects only
  their own account.
- The app has no button to delete an account yet.
- The visitor limit is best effort: each Cloudflare location counts on its own, and someone
  copying CarPick's headers could still spend credit. The prepaid balance, with no card and no
  top-up, caps the cost at the credit already there.
- The dev server and its `/api/*` backend are for local use. Don't expose them to a network
  (for example with `vite --host`), since the backend spends the auto.dev key on every request.

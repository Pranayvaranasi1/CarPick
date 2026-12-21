# Deploying to Cloudflare Pages

CarPick is hosted on [Cloudflare Pages](https://pages.cloudflare.com/) (free plan) at
<https://carpick-app.pages.dev>. Cloudflare builds the site from the GitHub repository on every push
to `main`: it runs the tests, builds into `dist/`, and publishes it. If a test fails, the live
site stays as it was. Pull requests get their own preview link.

GitHub Actions (`.github/workflows/checks.yml`) runs the same tests plus Prettier and the
type-checks on every push and pull request. It deploys nothing and needs no secrets.

## One-time setup

1. **Create the Pages project.** In the Cloudflare dashboard open **Workers & Pages → Create →
   Pages → Connect to Git**, install the Cloudflare GitHub app with access to **only this
   repository** (the repository can stay private), and pick it.
2. **Build settings.**

   | Setting                | Value                                        |
   | ---------------------- | -------------------------------------------- |
   | Project name           | `carpick-app` (the URL; `carpick` was taken) |
   | Production branch      | `main`                                       |
   | Framework preset       | None                                         |
   | Build command          | `npm test && npm run build`                  |
   | Build output directory | `dist`                                       |

   Node comes from `.node-version` (24), the same as the GitHub workflow.

3. **Environment variables** (**Settings → Variables and Secrets**, for Production and
   Preview). The Firebase values are the web app's config from the Firebase console
   (**Project settings → Your apps**), the same as in your local `.env`.

   | Variable                    | Value                                                 |
   | --------------------------- | ----------------------------------------------------- |
   | `VITE_FIREBASE_API_KEY`     | the web app's `apiKey`                                |
   | `VITE_FIREBASE_AUTH_DOMAIN` | the web app's `authDomain`                            |
   | `VITE_FIREBASE_PROJECT_ID`  | the web app's `projectId`                             |
   | `VITE_FIREBASE_APP_ID`      | the web app's `appId`                                 |
   | `VITE_SIGNIN_GOOGLE`        | `true`                                                |
   | `VITE_SIGNIN_APPLE`         | leave it out until Apple sign-in is set up and tested |
   | `VITE_DEALER_DATA`          | `off` until the site has its dealer-data backend      |

   Changing a variable takes effect on the next build: **Deployments → … → Retry deployment**.

4. **Authorize the site in Firebase.** In the Firebase console open **Authentication →
   Settings → Authorized domains** and add `carpick-app.pages.dev`. Sign-in is refused on any
   domain not listed there, including preview links.
5. **Publish the security rules.** The rules in the Firebase console (**Firestore Database →
   Rules**) must match `firestore.rules`.

## What's public and what isn't

The `VITE_*` values end up in the page, which is how Firebase web apps work: accounts are
protected by `firestore.rules` and the Authorized domains, not by hiding them.

Never add `AUTODEV_API_KEY`, `CARDOG_API_KEY`, or any other server-side key, as a Pages build
variable: anything passed to the build ends up in a public page. The Cardog key is a Pages
**secret** instead (see below), which only the Function on Cloudflare's servers can read. Locally the key lives only in `.env`.

Only `dist/` is published: the page, its scripts and styles, and the pictures in `public/`.
Git-ignored files (`.env`, session logs, local notes) are never in the repository, so
Cloudflare never sees them. `public/_headers` adds basic security headers to every response.

## What the hosted site can't do yet

Cloudflare Pages serves static files, and the hosted site is built with `VITE_DEALER_DATA=off`.
Dealer listings, photos for cars added by hand, market scores, price-drop checks and the price
vs miles chart need CarPick's backend, so the site says "Live dealer listings are coming soon"
there and never asks for them. They work locally with `npm run dev` and an auto.dev key.

Putting them online would need a server that holds the auto.dev key as a secret and limits how
often it calls auto.dev, so a public site can't use up the API's monthly quota. That isn't
planned for now: the hosted site stays static and free.

## Trying Cardog on a preview (the `cardog` branch)

The `cardog` branch adds a second listings provider, [Cardog](https://cardog.app)'s free API
plan (50 credits a month, 1 per search, no card), without changing auto.dev's code:

- `server/cardog.ts` checks a search, asks Cardog and returns listings in auto.dev's shape.
- `functions/api/find-cars.ts` is a Cloudflare Pages Function: on the hosted site it answers
  `/api/find-cars` from Cloudflare's servers with the `CARDOG_API_KEY` secret, so the key never
  reaches the browser. Nothing else under `/api` exists there.
- `VITE_DEALER_PROVIDER=cardog` switches the page: Find cars and saved searches ask Cardog when
  someone clicks Search, the ZIP is turned into coordinates first (OpenStreetMap, free), and the
  extras built on auto.dev stay off, so nothing spends credits in the background.

Cloudflare builds every pushed branch as a preview at `https://cardog.carpick-app.pages.dev`.
Previews read the **Preview** environment's variables, so production is unaffected:

1. Settings → Variables and Secrets → **Preview**: add `VITE_DEALER_PROVIDER` = `cardog`, and
   make sure `VITE_DEALER_DATA` isn't `off` there. Copy the `VITE_FIREBASE_*` and sign-in values
   if accounts should work on the preview.
2. Same place, add `CARDOG_API_KEY` as a **Secret** (encrypted), for Preview only.
3. Retry the branch's latest deployment, so the build picks up the variables.

When Cardog's credits run out it answers 402 until the month resets, and the page says the
month's free searches are used up. The free plan can't be charged: only buying a credit pack
or a paid plan would cost money.

**Switching back to auto.dev:** remove `VITE_DEALER_PROVIDER` (or set it to `autodev`). The
auto.dev code was never changed. Merging this branch into `main` would also deploy the Function
to production, where without a `CARDOG_API_KEY` secret it only answers "isn't set up".

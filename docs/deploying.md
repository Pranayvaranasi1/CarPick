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

Never add `AUTODEV_API_KEY`, or any other server-side key, as a Pages build variable: anything
passed to the build ends up in a public page. Locally the key lives only in `.env`.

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

## Trying Visor on a preview (the `visor` branch)

The `visor` branch answers every dealer feature from [Visor](https://visor.vin/api)'s API
instead of auto.dev, without changing auto.dev's code:

- `server/visor.ts` asks Visor and returns the same shapes as `server/autodev.ts`, so the page
  draws Find cars, photos, market scores, listing facts and the price vs miles chart unchanged.
- `server/visorApi.ts` routes the five `/api` paths. The local dev server uses it when
  `VITE_DEALER_PROVIDER=visor` (`npm run dev:visor`, with `VISOR_API_KEY` in `.env`).
- `functions/api/[[route]].ts` is a Cloudflare Pages Function that answers `/api/*` on the
  hosted site with the `VISOR_API_KEY` secret, so the key never reaches the browser. It only
  answers CarPick's own pages (`Sec-Fetch-Site` or `Referer`), allows each visitor 40 requests
  in 10 minutes (best effort: each Cloudflare copy counts on its own), and marks every answer
  `no-store` and `noindex`. `public/robots.txt` keeps crawlers off `/api/`.

**Cost.** Visor is pay-as-you-go from a prepaid balance. A new account gets a one-time $1
starter credit, and each listing search costs $0.002, so the credit covers about 500 searches.
With no card saved and auto top-up off, Visor can't charge anything: once the balance is gone
it answers 402 and the page says "CarPick's free Visor credit is used up, so live dealer
listings are paused." Requests per feature:

| Feature                                                  | Visor requests                                                                |
| -------------------------------------------------------- | ----------------------------------------------------------------------------- |
| Find cars, each page of 20                               | 1 (2 when the model is really a trim, like "430i")                            |
| Photo for a car added by hand                            | 1–2; a miss isn't asked again for 14 days                                     |
| Market scores (every 14 days, or when price/ZIP changes) | 1 (2 when 100 miles finds fewer than 5)                                       |
| Price vs miles chart (when the tab opens)                | 1 (2 when widening to 300 miles)                                              |
| Listing facts (once per saved car)                       | 1                                                                             |
| Price alerts                                             | 1 per alerted car, at most once a day on opening; Check prices now checks all |

**Visor's terms** (Public API Agreement 2026-12-08) are met by: the key staying on the server;
"Prices are dealers' asking prices: confirm with the dealer" and "Please don't copy or
republish these listings" under the results; an "as of" date on a saved Visor price once it's
over a day old (price checks already show when they were checked); nothing cached on the
server; photos shown from their own links, never copied. Saved cars count as the user's saved
vehicles, which the terms let CarPick keep beyond 30 days.

**Setting up the preview** at `https://visor.carpick-app.pages.dev` (production is unaffected):

1. Create a Visor account at https://visor.vin/account/api (no card), leave auto top-up off,
   and create an API key.
2. Cloudflare → Settings → Variables and Secrets → **Preview**: set `VITE_DEALER_PROVIDER` to
   `visor` and add `VISOR_API_KEY` as a **Secret**. Previews share these variables, so the
   `cardog` preview would also build as Visor on its next deploy.
3. Retry the branch's latest deployment, so the build picks them up.

**Switching back to auto.dev:** remove `VITE_DEALER_PROVIDER`. Merging this branch would also
deploy the Function to production, where without `VISOR_API_KEY` it only says the key is missing
(and the production build, with `VITE_DEALER_DATA=off`, never asks it).

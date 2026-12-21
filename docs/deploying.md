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

The plan to bring them online is a Cloudflare Worker that holds the auto.dev key as a secret,
accepts requests only from the site's own domain, checks each request, caches answers and
limits how often it calls auto.dev, so a public site can't use up the API's monthly quota.

# Deploying to GitHub Pages

Every push to `main` runs the tests, builds the app, and publishes it to GitHub Pages
(`.github/workflows/deploy.yml`). The built site uses relative paths, so it works from
`https://<your-username>.github.io/<repository>/`.

## One-time setup

1. **Turn on Pages.** In the repository, open **Settings → Pages** and set **Source** to
   **GitHub Actions**.
2. **Add the public Firebase settings as repository variables.** Open **Settings → Secrets and
   variables → Actions**, choose the **Variables** tab (not Secrets), and add each with **New
   repository variable**. The values are the ones in your local `.env`, from the Firebase
   console (**Project settings → Your apps →** the web app's config).

   | Variable                    | Value                                                    |
   | --------------------------- | -------------------------------------------------------- |
   | `VITE_FIREBASE_API_KEY`     | the web app's `apiKey`                                   |
   | `VITE_FIREBASE_AUTH_DOMAIN` | the web app's `authDomain`                               |
   | `VITE_FIREBASE_PROJECT_ID`  | the web app's `projectId`                                |
   | `VITE_FIREBASE_APP_ID`      | the web app's `appId`                                    |
   | `VITE_SIGNIN_GOOGLE`        | `true` to show **Continue with Google**, or leave it out |
   | `VITE_SIGNIN_APPLE`         | leave it out until Apple sign-in is set up and tested    |

   Without the four Firebase variables the site still works for guests, and its Log in page
   says accounts aren't set up.

3. **Run the workflow again** (**Actions → Deploy to GitHub Pages → Run workflow**) if the
   first deploy ran before the variables existed.
4. **Authorize the site in Firebase.** In the Firebase console, open **Authentication →
   Settings → Authorized domains** and add `<your-username>.github.io`, or sign-in is refused
   there.

## What's public and what isn't

The variables above are public by design: they end up in the page, which is how Firebase web
apps work. Use **Variables**, not Secrets, for them.

Never add `AUTODEV_API_KEY`, or any other server-side key, to this workflow as a variable or a
secret: anything passed to this build ends up in a public page. Locally the key lives only in
`.env`.

## What the hosted site can't do yet

GitHub Pages serves static files, so it has no backend. The features that call CarPick's
`/api/*` routes (dealer listings, photos for cars added by hand, market scores, dealer
features and price-drop checks, and the price vs miles chart) only work when running CarPick
locally with `npm run dev`. The dealer search says so on the hosted site.

The plan to bring them online is a small serverless proxy (such as a Cloudflare Worker) that
holds the auto.dev key as a secret, accepts requests only from the site's own domain, checks
each request, caches answers and limits how often it calls auto.dev, so a public site can't
use up the API's monthly quota.

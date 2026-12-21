# Running CarPick locally

## Requirements

- [Node.js](https://nodejs.org/) 22.12 or newer (the deploy workflow uses Node 24)
- For the account tests only: Java, for Firebase's local emulators (see [accounts.md](accounts.md))

## First run

```sh
npm install
cp .env.example .env   # then fill in what you need (below)
npm run dev            # http://localhost:5173
```

CarPick runs without any settings: guests can save, compare and score cars, and everything is
kept in that browser. Each setting in `.env` turns on more:

| Setting                                   | Turns on                                                                            |
| ----------------------------------------- | ----------------------------------------------------------------------------------- |
| `AUTODEV_API_KEY`                         | Dealer listings, photos, market scores, the price vs miles chart, price-drop checks |
| `VITE_FIREBASE_*` (four values)           | Accounts and sync ([accounts.md](accounts.md))                                      |
| `VITE_SIGNIN_GOOGLE`, `VITE_SIGNIN_APPLE` | The Continue with Google / Apple buttons                                            |

Get a free auto.dev key at [auto.dev](https://auto.dev). It's read only by the small backend
inside the Vite dev server (`server/autodev.ts`) and never reaches the browser. Restart
`npm run dev` after changing `.env`.

Git ignores `.env` and every other `.env.*` file except `.env.example`, whose values are all
empty.

## Commands

```sh
npm run dev            # run the app with its local backend
npm test               # unit tests (Vitest)
npm run test:rules     # Firestore rules and sign-in tests on the emulators (needs Java)
npm run build          # type-check the app and the server, then build into dist/
npm run preview        # serve the built site
npm run format         # format with Prettier
npm run emulators      # Firebase emulators (with npm run dev:emulators in a second terminal)
```

If `npm install` fails with `EACCES` or `EEXIST` inside `~/.npm/_cacache`, some of npm's cache
files aren't writable by your user. `npm install --cache <some new folder>` works around it.

# Accounts and sync

Anyone can use CarPick as a guest, and everything is saved in that browser (localStorage).
**Log in** (top right) signs in with [Firebase Authentication](https://firebase.google.com/docs/auth)
using email and password or Google. Once signed in, the shortlist (with each car's notes),
saved searches and settings sync to that account in Firestore, so they follow the person to
another device. The light/dark theme stays per device.

On logging in, CarPick asks whether to bring the browser's guest progress into the account.
Signing out goes back to that browser's guest progress.

## Who can read what

Each account's data lives in one Firestore document, `users/{uid}`. `firestore.rules` lets a
signed-in user read and write only the document with their own ID, and denies everything else.
Firebase checks this on its servers, so it holds even though the web settings are public.

The four `VITE_FIREBASE_*` values (API key, auth domain, project ID, app ID) are Firebase's
public web configuration. They're meant to be in the page. What protects accounts is:

- `firestore.rules`, which must be published to the Firebase project
- **Authorized domains** in Firebase Authentication, which limits the sites that can sign in

Until the four values are set, the Log in page says accounts aren't set up yet and the rest of
CarPick works as before.

## Sign-in buttons

**Continue with Google** and **Continue with Apple** each show only when their switch is `true`
(`VITE_SIGNIN_GOOGLE`, `VITE_SIGNIN_APPLE`), so a button appears only after that sign-in is
set up in Firebase and tested.

- **Google** is on. Its support email is a Google Group (`carpick-support@googlegroups.com`), so
  no personal address is shown on Google's sign-in screen.
- **Apple** is built but off: it needs a paid Apple Developer account.

## Testing without touching the real project

Firebase's local emulators run sign-in and the database on your computer with the same
`firestore.rules`. They need Java (on a Mac: `brew install openjdk`, then put
`/opt/homebrew/opt/openjdk/bin` on your `PATH`). The emulator project is `demo-carpick`.

- `npm run test:rules` starts the emulators, checks that an account can read and save only its
  own document, and signs up and logs in with Google and Apple.
- `npm run emulators` in one terminal and `npm run dev:emulators` in another runs CarPick
  against the emulators (settings in `.env.emulators`). Make test accounts with any
  `@carpick.test` email; they disappear when the emulators stop.
- To act as a second device, open the same page at `127.0.0.1` instead of `localhost`: the
  browser keeps their storage apart.

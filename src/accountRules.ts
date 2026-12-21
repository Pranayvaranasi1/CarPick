/** The Firebase project CarPick signs people in with (all safe to be in the page). */
export interface FirebaseSettings {
  apiKey: string;
  authDomain: string;
  projectId: string;
  appId: string;
}

/**
 * The Firebase settings from .env (VITE_FIREBASE_…), or null when they aren't filled in yet,
 * so CarPick can say sign-in isn't set up instead of failing.
 */
export function firebaseSettings(
  env: Record<string, string | undefined>,
): FirebaseSettings | null {
  const settings = {
    apiKey: env.VITE_FIREBASE_API_KEY?.trim() ?? "",
    authDomain: env.VITE_FIREBASE_AUTH_DOMAIN?.trim() ?? "",
    projectId: env.VITE_FIREBASE_PROJECT_ID?.trim() ?? "",
    appId: env.VITE_FIREBASE_APP_ID?.trim() ?? "",
  };
  return Object.values(settings).every((value) => value !== "")
    ? settings
    : null;
}

/** Which "Continue with…" buttons to show. Each is turned on in .env only once it's tested. */
export interface SignInProviders {
  google: boolean;
  apple: boolean;
}

/** Reads VITE_SIGNIN_GOOGLE and VITE_SIGNIN_APPLE: only "true" shows a button. */
export function signInProviders(
  env: Record<string, string | undefined>,
): SignInProviders {
  return {
    google: env.VITE_SIGNIN_GOOGLE?.trim() === "true",
    apple: env.VITE_SIGNIN_APPLE?.trim() === "true",
  };
}

/** A plain message for a Firebase sign-in error code, like "auth/wrong-password". */
export function authErrorMessage(code: string): string {
  // Firebase adds a note after the code for a bad key, like "auth/api-key-not-valid.-please…".
  if (
    code.startsWith("auth/api-key-not-valid") ||
    code === "auth/invalid-api-key"
  )
    return "Sign-in isn't set up right: check the Firebase settings in .env.";
  switch (code) {
    case "auth/configuration-not-found":
      return "Email sign-in isn't turned on yet in CarPick's Firebase project.";
    case "auth/invalid-email":
      return "That email address doesn't look right.";
    case "auth/missing-password":
      return "Enter your password.";
    case "auth/weak-password":
      return "Use a password with at least 6 characters.";
    case "auth/email-already-in-use":
      return "There's already an account with that email. Log in instead.";
    case "auth/invalid-credential":
    case "auth/wrong-password":
    case "auth/user-not-found":
      return "That email and password don't match an account.";
    case "auth/too-many-requests":
      return "Too many tries. Wait a minute, then try again.";
    case "auth/popup-closed-by-user":
    case "auth/cancelled-popup-request":
      return "The sign-in window was closed before finishing.";
    case "auth/popup-blocked":
      return "The browser blocked the sign-in window. Allow pop-ups for CarPick and try again.";
    case "auth/account-exists-with-different-credential":
      return "There's already a CarPick account with that email. Log in the way you first signed up.";
    case "auth/operation-not-allowed":
      return "That way of signing in isn't set up for CarPick yet.";
    case "auth/unauthorized-domain":
      return "This address isn't allowed to sign in yet. Add it under Authorized domains in Firebase.";
    case "auth/network-request-failed":
      return "Couldn't reach the sign-in service. Check your internet and try again.";
    default:
      return "Something went wrong signing in. Try again.";
  }
}

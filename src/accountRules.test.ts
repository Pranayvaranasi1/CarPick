import { describe, expect, it } from "vitest";
import {
  authErrorMessage,
  firebaseSettings,
  signInProviders,
} from "./accountRules";

describe("Firebase settings", () => {
  it("are read from .env, or null until every one is filled in", () => {
    const env = {
      VITE_FIREBASE_API_KEY: "key",
      VITE_FIREBASE_AUTH_DOMAIN: "carpick.firebaseapp.com",
      VITE_FIREBASE_PROJECT_ID: "carpick",
      VITE_FIREBASE_APP_ID: "1:2:web:3",
    };
    expect(firebaseSettings(env)).toEqual({
      apiKey: "key",
      authDomain: "carpick.firebaseapp.com",
      projectId: "carpick",
      appId: "1:2:web:3",
    });
    expect(firebaseSettings({ ...env, VITE_FIREBASE_APP_ID: " " })).toBeNull();
    expect(firebaseSettings({})).toBeNull();
  });
});

describe("Continue with Google / Apple buttons", () => {
  it("show only when switched on in .env", () => {
    expect(signInProviders({})).toEqual({ google: false, apple: false });
    expect(
      signInProviders({ VITE_SIGNIN_GOOGLE: "true", VITE_SIGNIN_APPLE: "no" }),
    ).toEqual({ google: true, apple: false });
    expect(
      signInProviders({
        VITE_SIGNIN_GOOGLE: " true ",
        VITE_SIGNIN_APPLE: "true",
      }),
    ).toEqual({ google: true, apple: true });
  });
});

describe("sign-in errors", () => {
  it("are said plainly", () => {
    expect(authErrorMessage("auth/invalid-credential")).toBe(
      "That email and password don't match an account.",
    );
    expect(authErrorMessage("auth/email-already-in-use")).toBe(
      "There's already an account with that email. Log in instead.",
    );
    expect(authErrorMessage("auth/operation-not-allowed")).toBe(
      "That way of signing in isn't set up for CarPick yet.",
    );
    expect(
      authErrorMessage("auth/api-key-not-valid.-please-pass-a-valid-api-key."),
    ).toBe("Sign-in isn't set up right: check the Firebase settings in .env.");
    expect(
      authErrorMessage("auth/account-exists-with-different-credential"),
    ).toBe(
      "There's already a CarPick account with that email. Log in the way you first signed up.",
    );
    expect(authErrorMessage("auth/something-new")).toBe(
      "Something went wrong signing in. Try again.",
    );
  });
});

import { initializeApp } from "firebase/app";
import {
  connectAuthEmulator,
  createUserWithEmailAndPassword,
  getAuth,
  GoogleAuthProvider,
  OAuthProvider,
  onAuthStateChanged,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
} from "firebase/auth";
import { authErrorMessage, type FirebaseSettings } from "./accountRules";
import { parseCloudCopy, type CloudCopy, type Snapshot } from "./syncRules";

/** Who's signed in. */
export interface SignedIn {
  uid: string;
  email: string | null;
}

/** A sign-in that worked, or the plain reason it didn't. */
export type SignInResult = { ok: true } | { ok: false; error: string };

/**
 * CarPick's accounts, through Firebase: sign up or log in with email, Google or Apple, and
 * each account's copy (cars, notes, searches, settings) saved in Firestore under users/{uid},
 * which only that account can read or change (see firestore.rules).
 */
export function connectAccounts(
  settings: FirebaseSettings,
  /** True for `npm run dev:emulators`: use Firebase's local emulators, not the real project. */
  useEmulators = false,
) {
  const app = initializeApp(settings);
  const auth = getAuth(app);
  if (useEmulators)
    connectAuthEmulator(auth, "http://127.0.0.1:9099", {
      disableWarnings: true,
    });
  /** Firestore (the small "lite" version: just read and save), loaded once signed in. */
  const firestore = import("firebase/firestore/lite").then((store) => {
    const db = store.getFirestore(app);
    if (useEmulators) store.connectFirestoreEmulator(db, "127.0.0.1", 8080);
    return { store, db };
  });

  const attempt = async (signIn: () => Promise<unknown>) => {
    try {
      await signIn();
      return { ok: true } as const;
    } catch (error) {
      const code =
        typeof error === "object" && error !== null && "code" in error
          ? String((error as { code: unknown }).code)
          : "";
      return { ok: false, error: authErrorMessage(code) } as const;
    }
  };

  return {
    /** Calls back with who's signed in now, and again whenever that changes. */
    onChange(callback: (user: SignedIn | null) => void): void {
      onAuthStateChanged(auth, (user) =>
        callback(user ? { uid: user.uid, email: user.email } : null),
      );
    },
    signUp: (email: string, password: string): Promise<SignInResult> =>
      attempt(() => createUserWithEmailAndPassword(auth, email, password)),
    logIn: (email: string, password: string): Promise<SignInResult> =>
      attempt(() => signInWithEmailAndPassword(auth, email, password)),
    withGoogle: (): Promise<SignInResult> =>
      attempt(() => signInWithPopup(auth, new GoogleAuthProvider())),
    withApple: (): Promise<SignInResult> => {
      const apple = new OAuthProvider("apple.com");
      apple.addScope("email");
      return attempt(() => signInWithPopup(auth, apple));
    },
    resetPassword: (email: string): Promise<SignInResult> =>
      attempt(() => sendPasswordResetEmail(auth, email)),
    signOut: () => signOut(auth),

    /** The account's copy in the cloud, or null when it has none yet. */
    async loadCopy(uid: string): Promise<CloudCopy | null> {
      const { store, db } = await firestore;
      const saved = (await store.getDoc(store.doc(db, "users", uid))).data();
      return parseCloudCopy(saved?.data, saved?.updatedAt);
    },
    /** Saves the account's copy to the cloud, returning when it was saved. */
    async saveCopy(uid: string, data: Snapshot): Promise<number> {
      const { store, db } = await firestore;
      const updatedAt = Date.now();
      await store.setDoc(store.doc(db, "users", uid), {
        data: JSON.stringify(data),
        updatedAt,
      });
      return updatedAt;
    },
  };
}

export type Accounts = ReturnType<typeof connectAccounts>;

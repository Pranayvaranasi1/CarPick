/// <reference types="node" />

import { deleteApp, initializeApp, type FirebaseApp } from "firebase/app";
import {
  connectAuthEmulator,
  getAdditionalUserInfo,
  getAuth,
  GoogleAuthProvider,
  OAuthProvider,
  signInWithCredential,
  signOut,
  type Auth,
  type AuthCredential,
} from "firebase/auth";
import {
  connectFirestoreEmulator,
  doc,
  getDoc,
  getFirestore,
  setDoc,
  terminate,
  type Firestore,
} from "firebase/firestore/lite";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

// Signs up and logs in with Google and Apple against Firebase's local emulators, the same way
// the "Continue with…" pop-ups finish. Runs with `npm run test:rules`; plain `npm test` skips it.
const authHost = process.env.FIREBASE_AUTH_EMULATOR_HOST;
const firestoreHost = process.env.FIRESTORE_EMULATOR_HOST;

/** The emulator accepts an unsigned ID token, like the one its pretend sign-in page makes. */
function fakeIdToken(sub: string, email: string): string {
  const part = (value: object) =>
    Buffer.from(JSON.stringify(value)).toString("base64url");
  return `${part({ alg: "none", typ: "JWT" })}.${part({ sub, email, email_verified: true })}.`;
}

const providers: [string, (token: string) => AuthCredential][] = [
  ["Google", (token) => GoogleAuthProvider.credential(token)],
  [
    "Apple",
    (token) => new OAuthProvider("apple.com").credential({ idToken: token }),
  ],
];

describe.skipIf(!authHost || !firestoreHost)(
  "Continue with Google / Apple",
  () => {
    let app: FirebaseApp;
    let auth: Auth;
    let db: Firestore;
    const copy = { data: '{"cars":"[]"}', updatedAt: 1 };

    beforeAll(async () => {
      app = initializeApp({ apiKey: "demo-key", projectId: "demo-carpick" });
      auth = getAuth(app);
      connectAuthEmulator(auth, `http://${authHost}`, {
        disableWarnings: true,
      });
      db = getFirestore(app);
      const [host, port] = (firestoreHost ?? "").split(":");
      connectFirestoreEmulator(db, host, Number(port));
      // Start each run with no accounts, so "first sign-in makes a new account" holds.
      await fetch(
        `http://${authHost}/emulator/v1/projects/demo-carpick/accounts`,
        {
          method: "DELETE",
        },
      );
    });
    afterAll(async () => {
      await signOut(auth);
      await terminate(db);
      await deleteApp(app);
    });

    const uids: Record<string, string> = {};

    for (const [name, credentialFor] of providers) {
      it(`${name}: signs up, saves cars, and logs back in to the same account`, async () => {
        const token = fakeIdToken(
          `${name}-person`,
          `${name.toLowerCase()}@carpick.test`,
        );

        const first = await signInWithCredential(auth, credentialFor(token));
        expect(getAdditionalUserInfo(first)?.isNewUser).toBe(true);
        const uid = first.user.uid;
        uids[name] = uid;
        await setDoc(doc(db, "users", uid), copy);
        await signOut(auth);

        const again = await signInWithCredential(auth, credentialFor(token));
        expect(getAdditionalUserInfo(again)?.isNewUser).toBe(false);
        expect(again.user.uid).toBe(uid);
        expect((await getDoc(doc(db, "users", uid))).data()).toEqual(copy);
        await signOut(auth);
      });
    }

    it("keeps the Google and Apple accounts' cars apart", async () => {
      const apple = fakeIdToken("Apple-person", "apple@carpick.test");
      await signInWithCredential(
        auth,
        new OAuthProvider("apple.com").credential({ idToken: apple }),
      );
      await expect(getDoc(doc(db, "users", uids.Google))).rejects.toMatchObject(
        { code: "permission-denied" },
      );
      await signOut(auth);
    });
  },
);

/// <reference types="node" />
import { readFileSync } from "node:fs";
import {
  assertFails,
  assertSucceeds,
  initializeTestEnvironment,
  type RulesTestEnvironment,
} from "@firebase/rules-unit-testing";
import { doc, getDoc, setDoc } from "firebase/firestore";
import { afterAll, beforeAll, beforeEach, describe, it } from "vitest";

// Checks firestore.rules against Firebase's local emulator, so it runs with `npm run test:rules`
// (which starts the emulator). Plain `npm test` skips it, since there's no emulator then.
const emulator = process.env.FIRESTORE_EMULATOR_HOST;

describe.skipIf(!emulator)(
  "Firestore rules: each account sees only its own cars",
  () => {
    let env: RulesTestEnvironment;
    const copy = { data: '{"cars":"[]"}', updatedAt: 1 };

    beforeAll(async () => {
      const [host, port] = (emulator ?? "").split(":");
      env = await initializeTestEnvironment({
        projectId: "demo-carpick",
        firestore: {
          rules: readFileSync("firestore.rules", "utf8"),
          host,
          port: Number(port),
        },
      });
    });
    beforeEach(() => env.clearFirestore());
    afterAll(() => env.cleanup());

    it("lets an account save and read its own copy", async () => {
      const alice = env.authenticatedContext("alice").firestore();
      await assertSucceeds(setDoc(doc(alice, "users/alice"), copy));
      await assertSucceeds(getDoc(doc(alice, "users/alice")));
    });

    it("stops an account reading or overwriting someone else's copy", async () => {
      await env.withSecurityRulesDisabled((admin) =>
        setDoc(doc(admin.firestore(), "users/bob"), copy),
      );
      const alice = env.authenticatedContext("alice").firestore();
      await assertFails(getDoc(doc(alice, "users/bob")));
      await assertFails(setDoc(doc(alice, "users/bob"), copy));
    });

    it("stops a signed-out visitor reading anyone's copy", async () => {
      await env.withSecurityRulesDisabled((admin) =>
        setDoc(doc(admin.firestore(), "users/bob"), copy),
      );
      const guest = env.unauthenticatedContext().firestore();
      await assertFails(getDoc(doc(guest, "users/bob")));
    });

    it("allows nothing outside users/{uid}", async () => {
      const alice = env.authenticatedContext("alice").firestore();
      await assertFails(setDoc(doc(alice, "shared/everything"), copy));
    });
  },
);

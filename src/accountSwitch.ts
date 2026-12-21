import {
  accountInUse,
  markSynced,
  switchToAccount,
  switchToGuest,
  writeSnapshot,
  type CloudCopy,
} from "./syncRules";

/**
 * Changing whose data is in this browser (logging in, signing out, or loading a newer cloud
 * copy) happens at the start of a fresh page load, before anything else reads or saves. That
 * way a lookup still finishing on the old page can't save guest cars into an account.
 */
export type AccountSwitch =
  | {
      kind: "account";
      uid: string;
      cloud: CloudCopy | null;
      bringGuest: boolean;
    }
  | { kind: "guest" }
  | { kind: "download"; uid: string; cloud: CloudCopy };

const PENDING_KEY = "carpick.pending-switch";

/** Reloads CarPick on its shortlist, making this switch first. */
export function switchAndReload(change: AccountSwitch): void {
  sessionStorage.setItem(PENDING_KEY, JSON.stringify(change));
  location.replace(location.pathname + location.search);
}

/** Makes a switch asked for before the reload. Runs before the rest of CarPick loads. */
function applyPendingSwitch(): void {
  const json = sessionStorage.getItem(PENDING_KEY);
  if (json === null) return;
  sessionStorage.removeItem(PENDING_KEY);
  let change: AccountSwitch;
  try {
    change = JSON.parse(json) as AccountSwitch;
  } catch {
    return;
  }
  const inUse = accountInUse(localStorage);
  if (change.kind === "guest") {
    if (inUse !== null) switchToGuest(localStorage);
  } else if (change.kind === "account") {
    // Another account's copy is here: put the guest's progress back first.
    if (inUse !== null && inUse !== change.uid) switchToGuest(localStorage);
    if (accountInUse(localStorage) === null)
      switchToAccount(
        localStorage,
        change.uid,
        change.cloud,
        change.bringGuest,
      );
  } else if (inUse === change.uid) {
    writeSnapshot(localStorage, change.cloud.data);
    markSynced(localStorage, change.cloud.data, change.cloud.updatedAt);
  }
}

try {
  applyPendingSwitch();
} catch {
  // Storage is blocked or full; CarPick opens with what's already saved.
}

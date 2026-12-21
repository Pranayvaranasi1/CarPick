/**
 * What CarPick keeps in an account, and how it moves between this browser and the account.
 *
 * Everything CarPick saves lives in the browser under these keys. As a guest they hold the
 * guest's progress. While signed in they hold the account's copy (kept in sync with the
 * cloud), and the guest's progress waits under GUEST_COPY_PREFIX until signing out.
 */

/** The browser keys an account keeps: cars (with notes), searches and settings. */
export const SYNCED_KEYS = [
  "used-car-compare.listings",
  "used-car-compare.search-area",
  "used-car-compare.last-location",
  "carpick.saved-searches",
  "carpick.last-search-zip",
  "carpick.must-haves",
  "carpick.priority-filters",
  "carpick.drives",
  "carpick.charge-days",
  "carpick.garage",
  "carpick.yearly-miles",
  "carpick.service-home",
  "carpick.service-radius",
] as const;

const LISTINGS_KEY = "used-car-compare.listings";
const SAVED_SEARCHES_KEY = "carpick.saved-searches";
/** Saved searches past this are dropped when merging (the same cap as saving one). */
const MAX_SAVED_SEARCHES = 20;

/** The guest's progress waits here (one key each) while an account is signed in. */
export const GUEST_COPY_PREFIX = "carpick.guest-copy.";
/** The account whose copy the synced keys hold right now; missing as a guest. */
export const ACCOUNT_IN_USE_KEY = "carpick.account-in-use";
/** The account's data as last saved to or loaded from the cloud, to spot new changes. */
const SYNCED_COPY_KEY = "carpick.synced-copy";
/** When the cloud copy last changed, as far as this browser knows (ms since 1970). */
const SYNCED_AT_KEY = "carpick.synced-at";
/** For each account, the guest progress already offered, so it's only offered once. */
const OFFERED_KEY = "carpick.guest-offered";

/** Everything an account keeps, by browser key (keys with nothing saved are left out). */
export type Snapshot = Record<string, string>;

/** An account's copy in the cloud. */
export interface CloudCopy {
  data: Snapshot;
  /** When it was saved (ms since 1970). */
  updatedAt: number;
}

/** The synced keys as they are in this browser now. */
export function readSnapshot(storage: Storage, prefix = ""): Snapshot {
  const snapshot: Snapshot = {};
  for (const key of SYNCED_KEYS) {
    const value = storage.getItem(prefix + key);
    if (value !== null) snapshot[key] = value;
  }
  return snapshot;
}

/** Makes the synced keys in this browser match the snapshot exactly. */
export function writeSnapshot(
  storage: Storage,
  snapshot: Snapshot,
  prefix = "",
): void {
  for (const key of SYNCED_KEYS) {
    const value = snapshot[key];
    if (value === undefined) storage.removeItem(prefix + key);
    else storage.setItem(prefix + key, value);
  }
}

/** True when two snapshots hold the same things. */
export function sameSnapshot(a: Snapshot, b: Snapshot): boolean {
  return SYNCED_KEYS.every((key) => a[key] === b[key]);
}

/** A cloud copy that looks right, or null (so a damaged one is never loaded). */
export function parseCloudCopy(
  data: unknown,
  updatedAt: unknown,
): CloudCopy | null {
  if (typeof data !== "string" || typeof updatedAt !== "number") return null;
  try {
    const parsed: unknown = JSON.parse(data);
    if (typeof parsed !== "object" || parsed === null || Array.isArray(parsed))
      return null;
    const snapshot: Snapshot = {};
    for (const key of SYNCED_KEYS) {
      const value = (parsed as Record<string, unknown>)[key];
      if (typeof value === "string") snapshot[key] = value;
    }
    return { data: snapshot, updatedAt };
  } catch {
    return null;
  }
}

function parseArray(json: string | undefined): unknown[] {
  try {
    const parsed: unknown = JSON.parse(json ?? "[]");
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

/** A text field of a saved item, or "" when it has none. */
function field(item: unknown, name: string): string {
  if (typeof item !== "object" || item === null) return "";
  const value = (item as Record<string, unknown>)[name];
  return typeof value === "string" ? value.trim().toLowerCase() : "";
}

/** How many cars and saved searches a snapshot holds. */
export function progressCounts(snapshot: Snapshot): {
  cars: number;
  searches: number;
} {
  return {
    cars: parseArray(snapshot[LISTINGS_KEY]).length,
    searches: parseArray(snapshot[SAVED_SEARCHES_KEY]).length,
  };
}

/** True when a guest has saved cars or searches worth bringing into an account. */
export function hasProgress(snapshot: Snapshot): boolean {
  const { cars, searches } = progressCounts(snapshot);
  return cars + searches > 0;
}

/** Adds the guest's items an account doesn't have yet (the same id, or same VIN/name, is a match). */
function mergeList(
  accountJson: string | undefined,
  guestJson: string | undefined,
  alsoSame: string,
  limit = Infinity,
): string {
  const account = parseArray(accountJson);
  const ids = new Set(account.map((item) => field(item, "id")));
  const others = new Set(account.map((item) => field(item, alsoSame)));
  const added = parseArray(guestJson).filter((item) => {
    const id = field(item, "id");
    const other = field(item, alsoSame);
    return !(id !== "" && ids.has(id)) && !(other !== "" && others.has(other));
  });
  return JSON.stringify([...account, ...added].slice(0, limit));
}

/**
 * The account after bringing a guest's progress in: the guest's cars and saved searches are
 * added (none twice), and the guest's settings fill in only what the account hasn't set.
 * Nothing already in the account is replaced.
 */
export function mergeGuestInto(account: Snapshot, guest: Snapshot): Snapshot {
  const merged: Snapshot = { ...guest, ...account };
  if (guest[LISTINGS_KEY] !== undefined)
    merged[LISTINGS_KEY] = mergeList(
      account[LISTINGS_KEY],
      guest[LISTINGS_KEY],
      "vin",
    );
  if (guest[SAVED_SEARCHES_KEY] !== undefined)
    merged[SAVED_SEARCHES_KEY] = mergeList(
      account[SAVED_SEARCHES_KEY],
      guest[SAVED_SEARCHES_KEY],
      "name",
      MAX_SAVED_SEARCHES,
    );
  if (guest["carpick.drives"] !== undefined)
    merged["carpick.drives"] = mergeList(
      account["carpick.drives"],
      guest["carpick.drives"],
      "name",
    );
  return merged;
}

/** A short fingerprint of a snapshot, to tell whether the guest's progress changed. */
function fingerprint(snapshot: Snapshot): string {
  const text = JSON.stringify(SYNCED_KEYS.map((key) => snapshot[key] ?? null));
  let hash = 5381;
  for (let i = 0; i < text.length; i++)
    hash = (hash * 33 + text.charCodeAt(i)) >>> 0;
  return `${text.length}-${hash.toString(36)}`;
}

function offeredMap(storage: Storage): Record<string, string> {
  try {
    const parsed: unknown = JSON.parse(storage.getItem(OFFERED_KEY) ?? "{}");
    return typeof parsed === "object" && parsed !== null
      ? (parsed as Record<string, string>)
      : {};
  } catch {
    return {};
  }
}

/** True when this guest progress should be offered to this account (once per change). */
export function shouldOfferGuest(
  storage: Storage,
  uid: string,
  guest: Snapshot,
): boolean {
  return hasProgress(guest) && offeredMap(storage)[uid] !== fingerprint(guest);
}

/** The account signed in here, or null as a guest. */
export function accountInUse(storage: Storage): string | null {
  return storage.getItem(ACCOUNT_IN_USE_KEY);
}

/**
 * Logs this browser into an account: sets the guest's progress aside, then fills the synced
 * keys with the account's copy (plus the guest's progress, if they chose to bring it).
 */
export function switchToAccount(
  storage: Storage,
  uid: string,
  cloud: CloudCopy | null,
  bringGuest: boolean,
): void {
  const guest = readSnapshot(storage);
  writeSnapshot(storage, guest, GUEST_COPY_PREFIX);
  const offered = offeredMap(storage);
  offered[uid] = fingerprint(guest);
  storage.setItem(OFFERED_KEY, JSON.stringify(offered));

  const fromCloud = cloud?.data ?? {};
  const account = bringGuest ? mergeGuestInto(fromCloud, guest) : fromCloud;
  writeSnapshot(storage, account);
  // What the cloud has now; if the guest's progress was added, that's a change to upload.
  storage.setItem(SYNCED_COPY_KEY, JSON.stringify(fromCloud));
  storage.setItem(SYNCED_AT_KEY, String(cloud?.updatedAt ?? 0));
  storage.setItem(ACCOUNT_IN_USE_KEY, uid);
}

/** Signs this browser out: the account's copy goes, and the guest's progress comes back. */
export function switchToGuest(storage: Storage): void {
  writeSnapshot(storage, readSnapshot(storage, GUEST_COPY_PREFIX));
  writeSnapshot(storage, {}, GUEST_COPY_PREFIX);
  storage.removeItem(SYNCED_COPY_KEY);
  storage.removeItem(SYNCED_AT_KEY);
  storage.removeItem(ACCOUNT_IN_USE_KEY);
}

/** The account's data as this browser last synced it. */
function syncedCopy(storage: Storage): Snapshot {
  return (
    parseCloudCopy(storage.getItem(SYNCED_COPY_KEY) ?? "{}", 0)?.data ?? {}
  );
}

/** When the cloud copy this browser has last changed (0 if never). */
export function syncedAt(storage: Storage): number {
  return Number(storage.getItem(SYNCED_AT_KEY)) || 0;
}

/** The account's changes in this browser not yet saved to the cloud, or null if none. */
export function unsavedChanges(storage: Storage): Snapshot | null {
  const now = readSnapshot(storage);
  return sameSnapshot(now, syncedCopy(storage)) ? null : now;
}

/** Notes that this copy is now what the cloud has. */
export function markSynced(
  storage: Storage,
  snapshot: Snapshot,
  at: number,
): void {
  storage.setItem(SYNCED_COPY_KEY, JSON.stringify(snapshot));
  storage.setItem(SYNCED_AT_KEY, String(at));
}

/**
 * What to do when an account opens, given its cloud copy: upload this browser's changes,
 * load the cloud's newer copy, or nothing. When both changed, the newest save (this one) wins.
 */
export function syncOnOpen(
  storage: Storage,
  cloud: CloudCopy | null,
): "upload" | "download" | "nothing" {
  if (unsavedChanges(storage) !== null || cloud === null) return "upload";
  if (
    cloud.updatedAt > syncedAt(storage) &&
    !sameSnapshot(cloud.data, readSnapshot(storage))
  )
    return "download";
  return "nothing";
}

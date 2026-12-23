/**
 * Everything this website keeps in the browser. Nothing here is sent to the platform.
 * A test checks this list against the storage modules, so a new draft cannot be added
 * without also being listed (and cleared) here.
 */
export const deviceData = [
  { prefix: 'studio-draft', label: 'Creator Studio profile, credits, portfolio and works' },
  { prefix: 'studio-projects', label: 'Creator Studio projects' },
  { prefix: 'onboarding-draft', label: 'Setup answers and notification choices' },
  { prefix: 'post-draft', label: 'A post you were writing' },
  { prefix: 'saved-listings', label: 'Saved opportunities' },
  { prefix: 'saved-searches', label: 'Saved Discover searches' },
  { prefix: 'application-draft:', label: 'Application drafts' },
  { prefix: 'listing-draft:', label: 'Listing drafts in an organization workspace' },
  { prefix: 'organization-draft', label: 'A draft organization registration' },
  { prefix: 'privacy-prefs', label: 'Privacy choices' },
] as const;

export interface DeviceStore {
  keys(): string[];
  remove(key: string): void;
}

export const browserDeviceStore: DeviceStore = {
  keys() {
    try {
      return Object.keys(window.localStorage);
    } catch {
      return [];
    }
  },
  remove(key) {
    try {
      window.localStorage.removeItem(key);
    } catch {
      // Nothing to remove.
    }
  },
};

const owns = (prefix: string, key: string) =>
  prefix.endsWith(':') ? key.startsWith(prefix) : key === prefix;

/** What is held right now: each kind with how many entries it has. */
export function heldDeviceData(store: DeviceStore) {
  const keys = store.keys();
  return deviceData
    .map((kind) => ({ ...kind, count: keys.filter((key) => owns(kind.prefix, key)).length }))
    .filter((kind) => kind.count > 0);
}

/** Removes everything this website keeps, and nothing else in the browser. Returns how many entries. */
export function clearDeviceData(store: DeviceStore): number {
  const mine = store.keys().filter((key) => deviceData.some((kind) => owns(kind.prefix, key)));
  for (const key of mine) store.remove(key);
  return mine.length;
}

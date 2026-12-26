import { ext } from '@/platform/browser';

export type StoredItems = Record<string, unknown>;

/** The smallest storage we need. The app, the tests and `pnpm dev` each have one. */
export interface StorageArea {
  getAll(): Promise<StoredItems>;
  set(items: StoredItems): Promise<void>;
  remove(keys: string[]): Promise<void>;
  /** Fires for writes from any tab. A removed key arrives as `undefined`. */
  onChange(listener: (changes: StoredItems) => void): void;
}

type ExtensionStorage = typeof chrome.storage;

/** Shared by every tab and the background worker. */
const extensionArea = (storage: ExtensionStorage): StorageArea => ({
  getAll: () => storage.local.get(null),
  set: (items) => storage.local.set(items),
  remove: (keys) => storage.local.remove(keys),
  onChange: (listener) =>
    storage.onChanged.addListener((changes, areaName) => {
      if (areaName !== 'local') return;
      listener(Object.fromEntries(Object.entries(changes).map(([key, { newValue }]) => [key, newValue])));
    }),
});

/** For `pnpm dev`, where there is no extension. Keys are prefixed so v1 data is never touched. */
const DEV_PREFIX = 'tq2dev:';
const parse = (json: string | null): unknown => (json === null ? undefined : JSON.parse(json));
const devArea: StorageArea = {
  getAll: async () =>
    Object.fromEntries(
      Object.entries(localStorage)
        .filter(([key]) => key.startsWith(DEV_PREFIX))
        .map(([key, json]) => [key.slice(DEV_PREFIX.length), parse(json)]),
    ),
  set: async (items) => {
    for (const [key, value] of Object.entries(items))
      localStorage.setItem(DEV_PREFIX + key, JSON.stringify(value));
  },
  remove: async (keys) => {
    for (const key of keys) localStorage.removeItem(DEV_PREFIX + key);
  },
  onChange: (listener) =>
    addEventListener('storage', ({ key, newValue }) => {
      if (key?.startsWith(DEV_PREFIX)) listener({ [key.slice(DEV_PREFIX.length)]: parse(newValue) });
    }),
};

export const openArea = (): StorageArea => (ext ? extensionArea(ext.storage) : devArea);

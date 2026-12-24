import { ext } from '../platform/browser';

export type Items = Record<string, unknown>;

/** The only place that knows where records physically live. */
export interface Area {
  getAll(): Promise<Items>;
  set(items: Items): Promise<void>;
  remove(keys: string[]): Promise<void>;
  /** Fires for writes from any tab. A removed key arrives as undefined. */
  onChange(listener: (changes: Items) => void): void;
}

const chromeArea = (api: typeof chrome): Area => ({
  getAll: () => api.storage.local.get(null),
  set: (items) => api.storage.local.set(items),
  remove: (keys) => api.storage.local.remove(keys),
  onChange: (listener) =>
    api.storage.onChanged.addListener((changes, name) => {
      if (name !== 'local') return;
      listener(Object.fromEntries(Object.entries(changes).map(([k, c]) => [k, c.newValue])));
    }),
});

/** `pnpm dev` runs as a normal page. Prefixed so it can never collide with v1 keys. */
const DEV = 'tq2dev:';
const devArea = (): Area => ({
  getAll: async () =>
    Object.fromEntries(
      Object.keys(localStorage)
        .filter((k) => k.startsWith(DEV))
        .map((k) => [k.slice(DEV.length), JSON.parse(localStorage.getItem(k)!)]),
    ),
  set: async (items) => {
    for (const [k, v] of Object.entries(items)) localStorage.setItem(DEV + k, JSON.stringify(v));
  },
  remove: async (keys) => keys.forEach((k) => localStorage.removeItem(DEV + k)),
  onChange: (listener) =>
    addEventListener('storage', (e) => {
      if (e.key?.startsWith(DEV))
        listener({ [e.key.slice(DEV.length)]: e.newValue ? JSON.parse(e.newValue) : undefined });
    }),
});

export const memoryArea = (items: Items = {}): Area & { items: Items } => {
  const listeners: ((c: Items) => void)[] = [];
  const emit = (c: Items) => listeners.forEach((l) => l(structuredClone(c)));
  return {
    items,
    getAll: async () => structuredClone(items),
    set: async (next) => {
      Object.assign(items, structuredClone(next));
      emit(next);
    },
    remove: async (keys) => {
      keys.forEach((k) => delete items[k]);
      emit(Object.fromEntries(keys.map((k) => [k, undefined])));
    },
    onChange: (l) => void listeners.push(l),
  };
};

export const openArea = (): Area => (ext ? chromeArea(ext) : devArea());

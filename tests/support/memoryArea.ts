import type { StorageArea, StoredItems } from '@/storage/area';

/** Storage in memory that tells every database on it about changes, as the browser does for tabs. */
export const memoryArea = (items: StoredItems = {}): StorageArea & { items: StoredItems } => {
  const listeners: ((changes: StoredItems) => void)[] = [];
  const emit = (changes: StoredItems) => {
    for (const listener of listeners) listener(structuredClone(changes));
  };
  return {
    items,
    getAll: async () => structuredClone(items),
    set: async (changes) => {
      Object.assign(items, structuredClone(changes));
      emit(changes);
    },
    remove: async (keys) => {
      for (const key of keys) delete items[key];
      emit(Object.fromEntries(keys.map((key) => [key, undefined])));
    },
    onChange: (listener) => {
      listeners.push(listener);
    },
  };
};

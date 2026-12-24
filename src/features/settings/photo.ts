/** The background photo lives in IndexedDB, away from records, so it never slows a data read. */
const open = (): Promise<IDBDatabase> =>
  new Promise((ok, no) => {
    const r = indexedDB.open('tq2-photo', 1);
    r.onupgradeneeded = () => r.result.createObjectStore('photo');
    r.onsuccess = () => ok(r.result);
    r.onerror = () => no(r.error);
  });
const run = async <T>(mode: IDBTransactionMode, work: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> => {
  const idb = await open();
  try {
    return await new Promise((ok, no) => {
      const r = work(idb.transaction('photo', mode).objectStore('photo'));
      r.onsuccess = () => ok(r.result);
      r.onerror = () => no(r.error);
    });
  } finally {
    idb.close();
  }
};

export const loadPhoto = (): Promise<Blob | undefined> => run('readonly', (s) => s.get('current'));
export const clearPhoto = (): Promise<unknown> => run('readwrite', (s) => s.delete('current'));

/** Shrinks to at most 2560px so a phone photo does not cost 10 MB on every new tab. */
export const savePhoto = async (file: File): Promise<void> => {
  const bitmap = await createImageBitmap(file).catch(() => {
    throw new Error('That file is not a picture this browser can open.');
  });
  const scale = Math.min(1, 2560 / Math.max(bitmap.width, bitmap.height));
  const canvas = new OffscreenCanvas(Math.round(bitmap.width * scale), Math.round(bitmap.height * scale));
  canvas.getContext('2d')!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  const blob = await canvas.convertToBlob({ type: 'image/jpeg', quality: 0.82 });
  await run('readwrite', (s) => s.put(blob, 'current'));
};

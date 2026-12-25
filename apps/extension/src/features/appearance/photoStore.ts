/** The background photo lives in IndexedDB, away from records, so it never slows a data read. */
const DATABASE = 'tq2-photo';
const STORE = 'photo';
const KEY = 'current';
/** A phone photo would otherwise cost 10 MB on every new tab. */
const MAX_SIDE = 2560;
const JPEG_QUALITY = 0.82;

const settle = <T>(request: IDBRequest<T>): Promise<T> =>
  new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });

const withStore = async <T>(
  mode: IDBTransactionMode,
  work: (store: IDBObjectStore) => IDBRequest<T>,
): Promise<T> => {
  const opening = indexedDB.open(DATABASE, 1);
  opening.onupgradeneeded = () => opening.result.createObjectStore(STORE);
  const database = await settle(opening);
  try {
    return await settle(work(database.transaction(STORE, mode).objectStore(STORE)));
  } finally {
    database.close();
  }
};

export const loadPhoto = (): Promise<Blob | undefined> =>
  withStore<Blob | undefined>('readonly', (store) => store.get(KEY));

export const clearPhoto = async (): Promise<void> => {
  await withStore('readwrite', (store) => store.delete(KEY));
};

export const savePhoto = async (file: File): Promise<void> => {
  const bitmap = await createImageBitmap(file).catch(() => {
    throw new Error('That file is not a picture this browser can open.');
  });
  const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
  const canvas = new OffscreenCanvas(Math.round(bitmap.width * scale), Math.round(bitmap.height * scale));
  const context = canvas.getContext('2d');
  if (!context) throw new Error('This browser cannot resize pictures.');
  context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  const photo = await canvas.convertToBlob({ type: 'image/jpeg', quality: JPEG_QUALITY });
  await withStore('readwrite', (store) => store.put(photo, KEY));
};

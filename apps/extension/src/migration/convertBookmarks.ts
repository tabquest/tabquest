import type { UnknownObject } from '@/storage/guards';
import type { Collection, Link } from '@/storage/records';
import { createIdKeeper, toTags, toText, type V1Reader } from './v1Reader';

/** Rows from both formats. A row whose id is already in `newer` is an old copy. */
const mergeFormats = (newer: UnknownObject[], older: UnknownObject[]): UnknownObject[] => {
  const newerIds = new Set(newer.map((row) => toText(row.id)));
  return [...newer, ...older.filter((row) => !toText(row.id) || !newerIds.has(toText(row.id)))];
};

const convertCollections = (rows: UnknownObject[], now: number): Collection[] => {
  const keepId = createIdKeeper();
  return rows
    .filter((folder) => !folder.isDefault && folder.id !== 'favorites')
    .map((folder, index) => ({
      id: keepId(folder, index),
      title: toText(folder.title) || 'Untitled',
      createdAt: now,
      updatedAt: now,
    }));
};

const convertLinks = (reader: V1Reader, rows: UnknownObject[], collections: Collection[]): Link[] => {
  const collectionIds = new Set(collections.map((collection) => collection.id));
  const keepId = createIdKeeper();
  return rows.flatMap((row, index): Link[] => {
    const url = toText(row.url);
    if (!url) {
      reader.skipped++;
      return [];
    }
    const folder = toText(row.folder) || toText(row.originalFolder);
    return [
      {
        id: keepId(row, index),
        title: toText(row.title) || url,
        url,
        tags: toTags(row.tags),
        collectionId: collectionIds.has(folder) ? folder : null,
        pinned: row.starred === true,
        createdAt: reader.toTime(row.dateAdded),
        updatedAt: reader.now,
      },
    ];
  });
};

/** The oldest format used two separate keys. v1 left them behind on upgrade. */
export const convertBookmarks = (reader: V1Reader): { collection: Collection[]; link: Link[] } => {
  const manager = reader.readObject('bookmarkManager');
  const folders = mergeFormats(
    reader.toRows('bookmarkManager', manager?.folders),
    reader.readRows('folders'),
  );
  const bookmarks = mergeFormats(
    reader.toRows('bookmarkManager', manager?.bookmarks),
    reader.readRows('bookmarks'),
  );
  const collection = convertCollections(folders, reader.now);
  return { collection, link: convertLinks(reader, bookmarks, collection) };
};

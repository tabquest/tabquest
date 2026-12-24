import { RAW_KEY } from '../../migration/run';
import { askPermission, ext, isWebUrl } from '../../platform/browser';
import { db } from '../../storage';
import { makeBackup, readBackup, restoreBackup } from '../../storage/backup';
import { stamp } from '../../storage/db';
import type { Collection, Link } from '../../storage/schema';
import { download } from '../../ui/download';

const day = () => new Date().toLocaleDateString('sv'); // YYYY-MM-DD, local
export const downloadBackup = (): void => download(`tabquest-backup-${day()}.json`, makeBackup(db.getState()));
export const downloadRaw = async (): Promise<void> => download(`tabquest-v1-original-${day()}.json`, (await db.area.getAll())[RAW_KEY] ?? {});

export const restoreFrom = async (file: File): Promise<string> => {
  const { added, unreadable } = await restoreBackup(db, readBackup(await file.text()));
  return `${added} items restored${unreadable ? `, ${unreadable} could not be read` : ''}`;
};

type Node = chrome.bookmarks.BookmarkTreeNode;
/** Each browser folder becomes a collection. Pages already saved are skipped, so it is safe to repeat. */
export const importBrowserBookmarks = async (): Promise<string> => {
  if (!ext) throw new Error('Only works in the installed extension.');
  if (!(await askPermission('bookmarks'))) return 'Nothing imported';
  const tree = await ext.bookmarks.getTree();
  let count = 0;
  await db.tx((s) => {
    count = 0;
    const seen = new Set(Object.values(s.link).map((l) => l.url));
    const names = new Map(Object.values(s.collection).map((c) => [c.title, c.id]));
    const collection: Collection[] = [];
    const link: Link[] = [];
    const walk = (node: Node, folder: string) => {
      if (isWebUrl(node.url)) {
        if (seen.has(node.url)) return;
        seen.add(node.url);
        if (!names.has(folder)) {
          const c = { ...stamp(), title: folder };
          names.set(folder, c.id);
          collection.push(c);
        }
        const base = stamp();
        link.push({ ...base, createdAt: node.dateAdded ?? base.createdAt, title: node.title || node.url, url: node.url, tags: [], collectionId: names.get(folder)!, pinned: false });
        count++;
      }
      node.children?.forEach((c) => walk(c, node.title || folder));
    };
    tree.forEach((n) => walk(n, 'Imported'));
    return { put: { collection, link } };
  });
  return count === 1 ? '1 bookmark imported' : `${count} bookmarks imported`;
};

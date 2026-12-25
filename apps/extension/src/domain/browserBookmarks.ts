import { isWebUrl } from '@/platform/url';
import type { AppState, Change } from '@/storage/database';
import { newRecordBase } from '@/storage/identity';
import type { Collection, Link } from '@/storage/records';

export interface BookmarkNode {
  title: string;
  url?: string | undefined;
  dateAdded?: number | undefined;
  children?: BookmarkNode[] | undefined;
}

/** Each browser folder becomes a collection. Pages already saved are skipped, so it is safe to repeat. */
export const importBookmarks =
  (tree: BookmarkNode[]) =>
  (state: AppState): Change & { put: { link: Link[]; collection: Collection[] } } => {
    const savedUrls = new Set(Object.values(state.link).map((link) => link.url));
    const collectionIds = new Map(Object.values(state.collection).map((c) => [c.title, c.id]));
    const collection: Collection[] = [];
    const link: Link[] = [];

    const collectionFor = (title: string): string => {
      const known = collectionIds.get(title);
      if (known) return known;
      const made = { ...newRecordBase(), title };
      collectionIds.set(title, made.id);
      collection.push(made);
      return made.id;
    };
    const visit = (node: BookmarkNode, folder: string): void => {
      if (isWebUrl(node.url)) {
        if (savedUrls.has(node.url)) return;
        savedUrls.add(node.url);
        const base = newRecordBase();
        link.push({
          ...base,
          createdAt: node.dateAdded ?? base.createdAt,
          title: node.title || node.url,
          url: node.url,
          tags: [],
          collectionId: collectionFor(folder),
          pinned: false,
        });
      }
      for (const child of node.children ?? []) visit(child, node.title || folder);
    };
    for (const node of tree) visit(node, 'Imported');
    return { put: { collection, link } };
  };

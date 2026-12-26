import type { AppState, Change, Decide } from '@/storage/database';
import type { Collection, Link, List, Task } from '@/storage/records';

/*
 * Lists hold tasks, collections hold bookmarks. Deleting one never deletes what is inside:
 * tasks go to the Inbox and bookmarks to Unsorted. The restore functions are the Undo;
 * things moved elsewhere since then stay where they are.
 */

export type GroupKind = 'list' | 'collection';

/**
 * The list to show a task in; null is the Inbox. A task whose list is damaged or missing goes there too,
 * or no screen would show it. The task itself keeps its `listId`, in case the list comes back.
 */
export const shownListId = (state: AppState, { listId }: Task): string | null =>
  listId && state.list[listId] ? listId : null;

/** The same for bookmarks; null is Unsorted. */
export const shownCollectionId = (state: AppState, { collectionId }: Link): string | null =>
  collectionId && state.collection[collectionId] ? collectionId : null;

export const deleteList =
  (id: string): Decide =>
  (state) => ({
    remove: { list: [id] },
    put: {
      task: Object.values(state.task)
        .filter((task) => task.listId === id)
        .map((task) => ({ ...task, listId: null })),
    },
  });

export const restoreList =
  (list: List, taskIds: string[]): Decide =>
  (state) => ({
    put: {
      list: [list],
      task: taskIds.flatMap((id) => {
        const task = state.task[id];
        return task?.listId === null ? [{ ...task, listId: list.id }] : [];
      }),
    },
  });

export const deleteCollection =
  (id: string): Decide =>
  (state) => ({
    remove: { collection: [id] },
    put: {
      link: Object.values(state.link)
        .filter((link) => link.collectionId === id)
        .map((link) => ({ ...link, collectionId: null })),
    },
  });

export const restoreCollection =
  (collection: Collection, linkIds: string[]): Decide =>
  (state) => ({
    put: {
      collection: [collection],
      link: linkIds.flatMap((id) => {
        const link = state.link[id];
        return link?.collectionId === null ? [{ ...link, collectionId: collection.id }] : [];
      }),
    },
  });

export const addGroup = (kind: GroupKind, group: List | Collection) => (): Change => ({
  put: { [kind]: [group] },
});

export const renameGroup =
  (kind: GroupKind, id: string, title: string): Decide =>
  (state) => {
    const group = state[kind][id];
    return group ? { put: { [kind]: [{ ...group, title }] } } : null;
  };

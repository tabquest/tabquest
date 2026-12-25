import { describe, expect, it } from 'vitest';
import { makeBackup } from '@/domain/backup';
import { deleteList, restoreList, shownCollectionId, shownListId } from '@/domain/groups';
import { saveLink } from '@/domain/library';
import { addTask, editTask } from '@/domain/tasks';
import { openTestDatabase } from '../support/testDatabase';

describe('lists', () => {
  it('a task never lands in a list that is gone, and deleting a list can be undone', async () => {
    const { db } = await openTestDatabase();
    const list = { id: 'L', title: 'Work', createdAt: 1, updatedAt: 1 };
    await db.update(() => ({ put: { list: [list] } }));
    await db.update(addTask('in', { listId: 'L' }));
    await db.update(addTask('moved', { listId: 'L' }));
    const [a, b] = Object.values(db.getState().task);
    await db.update(deleteList('L'));
    await db.update(editTask(a!.id, { title: 'in!', listId: 'L' }));
    expect(db.getState().task[a!.id]).toMatchObject({ title: 'in!', listId: null });
    await db.update(() => ({ put: { list: [{ ...list, id: 'M' }] } }));
    await db.update(editTask(b!.id, { listId: 'M' }));
    await db.update(restoreList(list, [a!.id, b!.id]));
    expect([a, b].map((t) => db.getState().task[t!.id]!.listId)).toEqual(['L', 'M']);
  });
  it('items of a damaged group are shown without one, and still know it after an edit or a backup', async () => {
    const base = { createdAt: 1, updatedAt: 1 };
    const { db } = await openTestDatabase({
      'list:l': { id: 'l', title: 7 },
      'task:t': { id: 't', title: 'Lost?', listId: 'l', ...base },
      'link:k': { id: 'k', url: 'https://a.example', collectionId: 'c', ...base },
    });
    const task = () => db.getState().task.t!;
    const link = () => db.getState().link.k!;
    expect(shownListId(db.getState(), task())).toBeNull();
    expect(shownCollectionId(db.getState(), link())).toBeNull();
    await db.update(editTask('t', { title: 'Found', listId: 'l', doneAt: 5 }));
    const { url, tags, collectionId } = link();
    await db.update(saveLink(link(), { url, tags, collectionId, title: 'A' }));
    expect(task()).toMatchObject({ title: 'Found', listId: 'l' });
    expect(link()).toMatchObject({ title: 'A', collectionId: 'c' });
    expect(JSON.stringify(makeBackup(db.getState()))).toMatch(
      /"listId":"l".*"collectionId":"c"|"collectionId":"c".*"listId":"l"/,
    );
  });
  it('deleting a list keeps its tasks in the Inbox', async () => {
    const { db } = await openTestDatabase({ 'list:L': { id: 'L', title: 'Work' } });
    await db.update(addTask('t', { listId: 'L' }));
    await db.update(deleteList('L'));
    expect(Object.values(db.getState().task)[0]).toMatchObject({ title: 't', listId: null });
    expect(db.getState().list).toEqual({});
  });
});

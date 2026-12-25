import { describe, expect, it } from 'vitest';
import { deleteList, restoreList } from '@/domain/groups';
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
  it('deleting a list keeps its tasks in the Inbox', async () => {
    const { db } = await openTestDatabase({ 'list:L': { id: 'L', title: 'Work' } });
    await db.update(addTask('t', { listId: 'L' }));
    await db.update(deleteList('L'));
    expect(Object.values(db.getState().task)[0]).toMatchObject({ title: 't', listId: null });
    expect(db.getState().list).toEqual({});
  });
});

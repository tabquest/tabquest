import { describe, expect, it } from 'vitest';
import { addStep, createQuest } from '@/domain/quests';
import { addTask } from '@/domain/tasks';
import { openTestDatabase } from '../support/testDatabase';

describe('storage', () => {
  it('two stale tabs never erase each other', async () => {
    const { db, openAnother, area } = await openTestDatabase();
    const other = await openAnother();
    await Promise.all([db.update(addTask('one')), other.update(addTask('two')), db.update(addTask('three'))]);
    expect(Object.keys(area.items)).toHaveLength(3);
    expect(Object.keys(other.getState().task)).toHaveLength(3);
  });
  it('two tabs editing one quest both count', async () => {
    const { db, openAnother } = await openTestDatabase();
    await db.update(createQuest({ title: 'q' }));
    const other = await openAnother();
    const id = Object.keys(db.getState().quest)[0]!;
    await Promise.all([db.update(addStep(id, 'from 1')), other.update(addStep(id, 'from 2'))]);
    expect(db.getState().quest[id]!.steps.map((x) => x.text)).toEqual(['from 1', 'from 2']);
  });
  it('leaves unreadable records exactly as they are', async () => {
    const bad = { id: 'x', body: 42 };
    const { db, area } = await openTestDatabase({
      'note:x': bad,
      'note:y': { id: 'y', body: 'ok', future: 1 },
    });
    expect(db.getState().unreadable).toEqual(['note:x']);
    const y = db.getState().note.y!;
    await expect(db.update(() => ({ put: { note: [{ ...y, id: 'x' }] } }))).rejects.toThrow('unreadable');
    await db.update(() => ({ put: { note: [{ ...y, body: 'edited' }] } }));
    expect(area.items['note:x']).toEqual(bad);
    expect(area.items['note:y']).toMatchObject({ body: 'edited', future: 1 });
  });
  it('shows items of a damaged or missing group without one, and brings them back with it', async () => {
    const base = { createdAt: 1, updatedAt: 1 };
    const { db, area } = await openTestDatabase({
      'list:l': { id: 'l', title: 7 },
      'task:t': { id: 't', title: 'Lost?', listId: 'l', ...base },
      'link:k': { id: 'k', url: 'https://a.example', collectionId: 'gone', ...base },
    });
    expect(db.getState().task.t?.listId).toBeNull();
    expect(db.getState().link.k?.collectionId).toBeNull();
    await area.set({ 'list:l': { id: 'l', title: 'Work', ...base } });
    await db.load();
    expect(db.getState().task.t?.listId).toBe('l');
  });
  it('writes nothing when the read fails', async () => {
    const { db, area } = await openTestDatabase();
    let writes = 0;
    area.getAll = async () => {
      throw new Error('disk');
    };
    area.set = async () => void writes++;
    await expect(db.update(addTask('x'))).rejects.toThrow('disk');
    expect(writes).toBe(0);
  });
});

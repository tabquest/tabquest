import { describe, expect, it } from 'vitest';
import { makeBackup, readBackup, restoreBackup } from '@/domain/backup';
import { activeQuests, createQuest, waitingQuests } from '@/domain/quests';
import { addTask } from '@/domain/tasks';
import { titles, webTab } from '../support/fixtures';
import { openTestDatabase } from '../support/testDatabase';

describe('backup', () => {
  it('round-trips, keeps newer edits, and never removes', async () => {
    const a = await openTestDatabase();
    await a.db.update(createQuest({ title: 'q', tabs: [webTab('x')] }));
    await a.db.update(addTask('t'));
    const file = readBackup(JSON.stringify(makeBackup(a.db.getState())));
    const b = await openTestDatabase();
    await b.db.update(addTask('mine'));
    expect(await restoreBackup(b.db, file)).toEqual({ added: 2, unreadable: 0 });
    expect(Object.keys(b.db.getState().task)).toHaveLength(2);
    expect(await restoreBackup(b.db, file)).toEqual({ added: 0, unreadable: 0 });
  });
  it('compares when items were edited, not when they were restored', async () => {
    const at = (title: string, updatedAt: number) =>
      readBackup(
        JSON.stringify({ app: 'tabquest', format: 2, records: { task: [{ id: 't', title, updatedAt }] } }),
      );
    const { db } = await openTestDatabase();
    await restoreBackup(db, at('old', 10));
    await restoreBackup(db, at('newer', 20));
    await restoreBackup(db, at('old', 10));
    expect(db.getState().task.t).toMatchObject({ title: 'newer', updatedAt: 20 });
  });
  it('keeps three quests active, the ones here first', async () => {
    const other = await openTestDatabase();
    for (const title of ['x', 'y', 'z']) await other.db.update(createQuest({ title }));
    const { db } = await openTestDatabase();
    for (const title of ['a', 'b']) await db.update(createQuest({ title }));
    await restoreBackup(db, makeBackup(other.db.getState()));
    expect(titles(activeQuests(db.getState())).sort()).toEqual(['a', 'b', 'z']);
    expect(titles(waitingQuests(db.getState())).sort()).toEqual(['x', 'y']);
  });
  it('a damaged item here stays as it is and does not stop the rest', async () => {
    const task = (id: string) => ({ id, title: id, createdAt: 1, updatedAt: 1 });
    const file = readBackup(
      JSON.stringify({ app: 'tabquest', format: 2, records: { task: [task('bad'), task('good')] } }),
    );
    const damaged = { id: 'bad', title: 7 };
    const { db, area } = await openTestDatabase({ 'task:bad': damaged });
    expect(await restoreBackup(db, file)).toEqual({ added: 1, unreadable: 1 });
    expect(db.getState().task.good?.title).toBe('good');
    expect((await area.getAll())['task:bad']).toEqual(damaged);
  });
  it('rejects other files', () => {
    for (const bad of ['', '{}', '[]', 'null', '{"app":"tabquest"}'])
      expect(() => readBackup(bad)).toThrow('not a TabQuest backup');
  });
});

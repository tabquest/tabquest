import { describe, expect, it } from 'vitest';
import * as M from '../src/features/quests/model';
import { addTask, deleteList, dueGroups, editTask, nextReminder, restoreList, ringing, toggleTask } from '../src/features/library/tasks';
import { makeBackup, readBackup, restoreBackup } from '../src/storage/backup';
import { memoryArea } from '../src/storage/area';
import { Db, type Lock } from '../src/storage/db';

const makeLock = (): Lock => {
  let tail: Promise<unknown> = Promise.resolve();
  return (work) => {
    const run = tail.then(work, work);
    tail = run.catch(() => {});
    return run as never;
  };
};
const setup = async (items = {}) => {
  const area = memoryArea(items);
  const lock = makeLock();
  const db = new Db(area, lock);
  await db.load();
  return { area, db, tab2: async () => { const d = new Db(area, lock); await d.load(); return d; } };
};
const tab = (n: string) => ({ url: `https://${n}.com`, title: n });
const titles = (qs: { title: string }[]) => qs.map((q) => q.title);

describe('quests', () => {
  it('keeps three active, newest first, and sends the oldest to waiting', async () => {
    const { db } = await setup();
    let last = null;
    for (const title of ['a', 'b', 'c', 'd']) last = await db.tx(M.createQuest({ title }));
    expect(M.sentToWaiting(last)!.title).toBe('a');
    expect(titles(M.activeQuests(db.getState()))).toEqual(['d', 'c', 'b']);
    expect(titles(M.waitingQuests(db.getState()))).toEqual(['a']);
    await db.tx(M.makeCurrent(M.waitingQuests(db.getState())[0]!.id));
    expect(titles(M.activeQuests(db.getState()))).toEqual(['a', 'd', 'c']);
  });
  it('never invents a next step', async () => {
    const { db } = await setup();
    await db.tx(M.createQuest({ title: ' ', step: '  ' }));
    const q = M.activeQuests(db.getState())[0]!;
    expect([q.title, q.steps]).toEqual(['Untitled quest', []]);
    await db.tx(M.addStep(q.id, 'mine'));
    expect(M.nextStep(db.getState().quest[q.id]!)!.text).toBe('mine');
  });
  it('parking again adds tabs and never drops saved ones', async () => {
    const { db } = await setup();
    await db.tx(M.createQuest({ title: 'q', tabs: [tab('x'), tab('x'), tab('y')] }));
    const id = M.activeQuests(db.getState())[0]!.id;
    await db.tx(M.parkInto(id, [tab('y'), tab('z')], 'new first step'));
    const q = db.getState().quest[id]!;
    expect(titles(q.tabs)).toEqual(['x', 'y', 'z']);
    expect(M.nextStep(q)!.text).toBe('new first step');
  });
  it('only finishing finishes it, not the last step, and it can come back', async () => {
    const { db } = await setup();
    await db.tx(M.createQuest({ title: 'q', step: 's' }));
    const q = M.activeQuests(db.getState())[0]!;
    await db.tx(M.startFocus(q.id));
    await db.tx(M.toggleStep(q.id, q.steps[0]!.id));
    expect(db.getState().quest[q.id]!.status).toBe('active');
    await db.tx(M.finishQuest(q.id));
    expect(db.getState().focus).toBeNull();
    expect(titles(M.finishedQuests(db.getState()))).toEqual(['q']);
    await db.tx(M.makeCurrent(q.id));
    expect(db.getState().quest[q.id]).toMatchObject({ status: 'active', doneAt: null });
  });
  it('search text is never treated as a pattern', async () => {
    const { db } = await setup();
    await db.tx(M.createQuest({ title: 'Learn C++ (basics)' }));
    for (const text of ['c++', '(', 'basics learn']) expect(M.findQuests(db.getState(), text)).toHaveLength(1);
    for (const text of ['[', '\\', '*']) expect(M.findQuests(db.getState(), text)).toHaveLength(0);
  });
  it('the week starts on Monday', () => {
    expect(new Date(M.weekStart(new Date(2026, 11, 27, 9))).getDate()).toBe(21); // a Sunday
    expect(new Date(M.weekStart(new Date(2026, 11, 28, 0))).getDate()).toBe(28); // a Monday
  });
});

describe('storage', () => {
  it('two stale tabs never erase each other', async () => {
    const { db, tab2, area } = await setup();
    const other = await tab2();
    await Promise.all([db.tx(addTask('one')), other.tx(addTask('two')), db.tx(addTask('three'))]);
    expect(Object.keys(area.items)).toHaveLength(3);
    expect(Object.keys(other.getState().task)).toHaveLength(3);
  });
  it('two tabs editing one quest both count', async () => {
    const { db, tab2 } = await setup();
    await db.tx(M.createQuest({ title: 'q' }));
    const other = await tab2();
    const id = Object.keys(db.getState().quest)[0]!;
    await Promise.all([db.tx(M.addStep(id, 'from 1')), other.tx(M.addStep(id, 'from 2'))]);
    expect(db.getState().quest[id]!.steps.map((x) => x.text)).toEqual(['from 1', 'from 2']);
  });
  it('saving the editor keeps steps another tab added, ticked or removed', () => {
    const step = (id: string, done = false) => ({ id, text: id, done });
    const opened = [step('a'), step('b'), step('c')];
    const edited = [{ ...step('a'), text: ' a2 ' }, step('b'), step('c'), step('mine'), { ...step('blank'), text: ' ' }];
    const stored = [step('a'), step('b', true), step('theirs')];
    expect(M.mergeSteps(opened, edited, stored)).toEqual([{ ...step('a'), text: 'a2' }, step('b', true), step('mine'), step('theirs')]);
  });
  it('a task never lands in a list that is gone, and deleting a list can be undone', async () => {
    const { db } = await setup();
    const list = { id: 'L', title: 'Work', createdAt: 1, updatedAt: 1 };
    await db.tx(() => ({ put: { list: [list] } }));
    await db.tx(addTask('in', { listId: 'L' }));
    await db.tx(addTask('moved', { listId: 'L' }));
    const [a, b] = Object.values(db.getState().task);
    await db.tx(deleteList('L'));
    await db.tx(editTask(a!.id, { title: 'in!', listId: 'L' }));
    expect(db.getState().task[a!.id]).toMatchObject({ title: 'in!', listId: null });
    await db.tx(() => ({ put: { list: [{ ...list, id: 'M' }] } }));
    await db.tx(editTask(b!.id, { listId: 'M' }));
    await db.tx(restoreList(list, [a!.id, b!.id]));
    expect([a, b].map((t) => db.getState().task[t!.id]!.listId)).toEqual(['L', 'M']);
  });
  it('leaves unreadable records exactly as they are', async () => {
    const bad = { id: 'x', body: 42 };
    const { db, area } = await setup({ 'note:x': bad, 'note:y': { id: 'y', body: 'ok', future: 1 } });
    expect(db.getState().unreadable).toEqual(['note:x']);
    const y = db.getState().note.y!;
    await expect(db.tx(() => ({ put: { note: [{ ...y, id: 'x' }] } }))).rejects.toThrow('unreadable');
    await db.tx(() => ({ put: { note: [{ ...y, body: 'edited' }] } }));
    expect(area.items['note:x']).toEqual(bad);
    expect(area.items['note:y']).toMatchObject({ body: 'edited', future: 1 });
  });
  it('writes nothing when the read fails', async () => {
    const { db, area } = await setup();
    let writes = 0;
    area.getAll = async () => { throw new Error('disk'); };
    area.set = async () => void writes++;
    await expect(db.tx(addTask('x'))).rejects.toThrow('disk');
    expect(writes).toBe(0);
  });
});

describe('tasks', () => {
  const now = new Date(2026, 11, 24, 12, 0);
  it('overdue tasks stay visible', async () => {
    const { db } = await setup();
    await db.tx(addTask('late', { due: '2026-12-20T09:00' }));
    await db.tx(addTask('today, any time', { due: '2026-12-24' }));
    await db.tx(addTask('earlier today', { due: '2026-12-24T08:00' }));
    await db.tx(addTask('no date'));
    const g = dueGroups(db.getState(), now);
    expect([titles(g.overdue), titles(g.today)]).toEqual([['late'], ['earlier today', 'today, any time']]);
  });
  it('rings once, and again after the date changes', async () => {
    const { db } = await setup();
    await db.tx(addTask('t', { due: '2026-12-24T11:00' }));
    const id = Object.keys(db.getState().task)[0]!;
    expect(ringing(db.getState(), now.getTime())).toHaveLength(1);
    await db.tx(editTask(id, { reminded: true }));
    expect(ringing(db.getState(), now.getTime())).toHaveLength(0);
    await db.tx(editTask(id, { due: '2026-12-24T13:00' }));
    expect(nextReminder(db.getState(), now.getTime())).toBe(new Date(2026, 11, 24, 13).getTime());
    await db.tx(toggleTask(id));
    expect(nextReminder(db.getState(), now.getTime())).toBeNull();
  });
  it('deleting a list keeps its tasks in the Inbox', async () => {
    const { db } = await setup({ 'list:L': { id: 'L', title: 'Work' } });
    await db.tx(addTask('t', { listId: 'L' }));
    await db.tx(deleteList('L'));
    expect(Object.values(db.getState().task)[0]).toMatchObject({ title: 't', listId: null });
    expect(db.getState().list).toEqual({});
  });
});

describe('backup', () => {
  it('round-trips, keeps newer edits, and never removes', async () => {
    const a = await setup();
    await a.db.tx(M.createQuest({ title: 'q', tabs: [tab('x')] }));
    await a.db.tx(addTask('t'));
    const file = readBackup(JSON.stringify(makeBackup(a.db.getState())));
    const b = await setup();
    await b.db.tx(addTask('mine'));
    expect(await restoreBackup(b.db, file)).toEqual({ added: 2, unreadable: 0 });
    expect(Object.keys(b.db.getState().task)).toHaveLength(2);
    expect(await restoreBackup(b.db, file)).toEqual({ added: 0, unreadable: 0 });
  });
  it('compares when items were edited, not when they were restored', async () => {
    const at = (title: string, updatedAt: number) => readBackup(JSON.stringify({ app: 'tabquest', format: 2, records: { task: [{ id: 't', title, updatedAt }] } }));
    const { db } = await setup();
    await restoreBackup(db, at('old', 10));
    await restoreBackup(db, at('newer', 20));
    await restoreBackup(db, at('old', 10));
    expect(db.getState().task.t).toMatchObject({ title: 'newer', updatedAt: 20 });
  });
  it('keeps three quests active, the ones here first', async () => {
    const other = await setup();
    for (const title of ['x', 'y', 'z']) await other.db.tx(M.createQuest({ title }));
    const { db } = await setup();
    for (const title of ['a', 'b']) await db.tx(M.createQuest({ title }));
    await restoreBackup(db, makeBackup(other.db.getState()));
    expect(titles(M.activeQuests(db.getState())).sort()).toEqual(['a', 'b', 'z']);
    expect(titles(M.waitingQuests(db.getState())).sort()).toEqual(['x', 'y']);
  });
  it('rejects other files', () => {
    for (const bad of ['', '{}', '[]', 'null', '{"app":"tabquest"}']) expect(() => readBackup(bad)).toThrow('not a TabQuest backup');
  });
});

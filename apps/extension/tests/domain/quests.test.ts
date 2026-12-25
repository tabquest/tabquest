import { describe, expect, it } from 'vitest';
import {
  activeQuests,
  addStep,
  addTabs,
  createQuest,
  deleteQuest,
  displacedQuest,
  findQuests,
  finishedQuests,
  finishQuest,
  makeCurrent,
  mergeSteps,
  nextStep,
  reopenQuest,
  restoreQuest,
  setStepDone,
  startFocus,
  waitingQuests,
} from '@/domain/quests';
import { titles, webTab } from '../support/fixtures';
import { openTestDatabase } from '../support/testDatabase';

describe('quests', () => {
  it('keeps three active, newest first, and sends the oldest to waiting', async () => {
    const { db } = await openTestDatabase();
    let last = null;
    for (const title of ['a', 'b', 'c', 'd']) last = await db.update(createQuest({ title }));
    expect(displacedQuest(last)!.title).toBe('a');
    expect(titles(activeQuests(db.getState()))).toEqual(['d', 'c', 'b']);
    expect(titles(waitingQuests(db.getState()))).toEqual(['a']);
    await db.update(makeCurrent(waitingQuests(db.getState())[0]!.id));
    expect(titles(activeQuests(db.getState()))).toEqual(['a', 'd', 'c']);
  });
  it('never invents a next step', async () => {
    const { db } = await openTestDatabase();
    await db.update(createQuest({ title: ' ', step: '  ' }));
    const q = activeQuests(db.getState())[0]!;
    expect([q.title, q.steps]).toEqual(['Untitled quest', []]);
    await db.update(addStep(q.id, 'mine'));
    expect(nextStep(db.getState().quest[q.id]!)!.text).toBe('mine');
  });
  it('saving again adds tabs and never drops saved ones', async () => {
    const { db } = await openTestDatabase();
    await db.update(createQuest({ title: 'q', tabs: [webTab('x'), webTab('x'), webTab('y')] }));
    const id = activeQuests(db.getState())[0]!.id;
    await db.update(addTabs(id, [webTab('y'), webTab('z')], 'new first step'));
    const q = db.getState().quest[id]!;
    expect(titles(q.tabs)).toEqual(['x', 'y', 'z']);
    expect(nextStep(q)!.text).toBe('new first step');
  });
  it('only finishing finishes it, not the last step, and it can come back', async () => {
    const { db } = await openTestDatabase();
    await db.update(createQuest({ title: 'q', step: 's' }));
    const q = activeQuests(db.getState())[0]!;
    await db.update(startFocus(q.id));
    await db.update(setStepDone(q.id, q.steps[0]!.id, true));
    expect(db.getState().quest[q.id]!.status).toBe('active');
    await db.update(finishQuest(q.id));
    expect(db.getState().focus).toBeNull();
    expect(titles(finishedQuests(db.getState()))).toEqual(['q']);
    await db.update(makeCurrent(q.id));
    expect(db.getState().quest[q.id]).toMatchObject({ status: 'active', doneAt: null });
  });
  it('ticking the same step in two tabs leaves it done', async () => {
    const { db } = await openTestDatabase();
    await db.update(createQuest({ title: 'q', step: 's' }));
    const q = activeQuests(db.getState())[0]!;
    for (let tab = 0; tab < 2; tab++) await db.update(setStepDone(q.id, q.steps[0]!.id, true));
    expect(db.getState().quest[q.id]!.steps[0]!.done).toBe(true);
  });
  it('undoing a finish or a delete keeps three active', async () => {
    const { db } = await openTestDatabase();
    for (const title of ['a', 'b', 'c']) await db.update(createQuest({ title }));
    const c = activeQuests(db.getState())[0]!;
    await db.update(finishQuest(c.id));
    await db.update(createQuest({ title: 'd' }));
    const change = await db.update(reopenQuest(c.id, 'active'));
    expect(displacedQuest(change)!.title).toBe('a');
    expect(titles(activeQuests(db.getState()))).toHaveLength(3);
    await db.update(deleteQuest(c.id));
    await db.update(createQuest({ title: 'e' }));
    await db.update(restoreQuest(c));
    expect(activeQuests(db.getState())).toHaveLength(3);
    expect(db.getState().quest[c.id]!.status).toBe('active');
  });
  it('search text is never treated as a pattern', async () => {
    const { db } = await openTestDatabase();
    await db.update(createQuest({ title: 'Learn C++ (basics)' }));
    for (const text of ['c++', '(', 'basics learn']) expect(findQuests(db.getState(), text)).toHaveLength(1);
    for (const text of ['[', '\\', '*']) expect(findQuests(db.getState(), text)).toHaveLength(0);
  });
  it('saving the editor keeps steps another tab added, ticked or removed', () => {
    const step = (id: string, done = false) => ({ id, text: id, done });
    const opened = [step('a'), step('b'), step('c')];
    const edited = [
      { ...step('a'), text: ' a2 ' },
      step('b'),
      step('c'),
      step('mine'),
      { ...step('blank'), text: ' ' },
    ];
    const stored = [step('a'), step('b', true), step('theirs')];
    expect(mergeSteps(opened, edited, stored)).toEqual([
      { ...step('a'), text: 'a2' },
      step('b', true),
      step('mine'),
      step('theirs'),
    ]);
  });
});

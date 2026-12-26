import { describe, expect, it } from 'vitest';
import {
  addTask,
  dueReminders,
  dueTasks,
  editTask,
  newTask,
  nextReminderTime,
  setTaskDone,
  undoTypedDue,
} from '@/domain/tasks';
import { titles } from '../support/fixtures';
import { openTestDatabase } from '../support/testDatabase';

describe('tasks', () => {
  const now = new Date(2026, 11, 24, 12, 0);
  it('overdue tasks stay visible', async () => {
    const { db } = await openTestDatabase();
    await db.update(addTask('late', { due: '2026-12-20T09:00' }));
    await db.update(addTask('today, any time', { due: '2026-12-24' }));
    await db.update(addTask('earlier today', { due: '2026-12-24T08:00' }));
    await db.update(addTask('no date'));
    const g = dueTasks(db.getState(), now);
    expect([titles(g.overdue), titles(g.today)]).toEqual([['late'], ['earlier today', 'today, any time']]);
  });
  it('rings once, and again after the date changes', async () => {
    const { db } = await openTestDatabase();
    await db.update(addTask('t', { due: '2026-12-24T11:00' }));
    const id = Object.keys(db.getState().task)[0]!;
    expect(dueReminders(db.getState(), now.getTime())).toHaveLength(1);
    await db.update(editTask(id, { reminded: true }));
    expect(dueReminders(db.getState(), now.getTime())).toHaveLength(0);
    await db.update(editTask(id, { due: '2026-12-24T13:00' }));
    expect(nextReminderTime(db.getState(), now.getTime())).toBe(new Date(2026, 11, 24, 13).getTime());
    await db.update(setTaskDone(id, true));
    expect(nextReminderTime(db.getState(), now.getTime())).toBeNull();
  });

  describe('undo of a date read from the text', () => {
    const typed = {
      title: 'Pay rent',
      due: '2026-12-25T09:00',
      typed: ' Pay rent friday 9am',
      fallbackDue: null,
    };
    const openWithTypedTask = async () => {
      const { db } = await openTestDatabase();
      const task = newTask(typed.title, { due: typed.due })!;
      await db.update(() => ({ put: { task: [task] } }));
      return { db, id: task.id };
    };
    it('gives the typed words back', async () => {
      const { db, id } = await openWithTypedTask();
      await db.update(undoTypedDue(id, typed));
      expect(db.getState().task[id]).toMatchObject({ title: 'Pay rent friday 9am', due: null });
    });
    it('keeps what was changed since', async () => {
      const { db, id } = await openWithTypedTask();
      await db.update(editTask(id, { title: 'Pay the rent', due: '2026-12-31', doneAt: 5 }));
      await db.update(undoTypedDue(id, typed));
      expect(db.getState().task[id]).toMatchObject({ title: 'Pay the rent', due: '2026-12-31', doneAt: 5 });
    });
    it('does not bring back a deleted task', async () => {
      const { db, id } = await openWithTypedTask();
      await db.update(() => ({ remove: { task: [id] } }));
      await db.update(undoTypedDue(id, typed));
      expect(db.getState().task).toEqual({});
    });
  });
});

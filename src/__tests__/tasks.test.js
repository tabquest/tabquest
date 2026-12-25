import { checkDueReminders } from '../services/reminderService';
import { DEFAULT_FOLDERS, isInFolder } from '../utils/taskFolders';
import { escapeRegExp } from '../utils/regex';

const DAY = 24 * 60 * 60 * 1000;
const folders = [...DEFAULT_FOLDERS, { id: 'work', title: 'Work' }];
const task = (extra) => ({ id: '1', title: 'T', folder: 'work', completed: false, reminderDateTime: new Date().toISOString(), ...extra });
const at = (ms) => new Date(Date.now() + ms).toISOString();
const shownIn = (t) => folders.filter(f => isInFolder(t, f.id, folders)).map(f => f.id);

test.each([
  ['overdue in a list', { reminderDateTime: at(-3 * DAY) }, ['today', 'work']],
  ['due later in a list', { reminderDateTime: at(3 * DAY) }, ['work']],
  ['added to Today for later', { folder: 'today', reminderDateTime: at(3 * DAY) }, ['today']],
  ['no date', { reminderDateTime: '' }, ['work']],
  ['unreadable date', { reminderDateTime: 'soon' }, ['work']],
  ['completed', { completed: true, folder: 'archive' }, ['archive']],
  ['unfinished, list deleted', { folder: 'archive' }, ['archive']],
  ['its list no longer exists', { folder: 'gone' }, ['archive']],
])('a task is never hidden: %s', (_, extra, expected) => {
  expect(shownIn(task(extra))).toEqual(expected);
});

test('only due, unfinished tasks that were not announced ring', () => {
  const tasks = [
    task({ id: 'due', reminderDateTime: at(-1000) }),
    task({ id: 'later', reminderDateTime: at(DAY) }),
    task({ id: 'told', reminderDateTime: at(-1000), reminderSent: true }),
    task({ id: 'done', reminderDateTime: at(-1000), completed: true }),
    task({ id: 'archived', reminderDateTime: at(-1000), folder: 'archive' }),
  ];
  expect(checkDueReminders({ tasks, folders }).map(t => t.id)).toEqual(['due']);
});

test('a hidden tab waits, so the tab being looked at rings', () => {
  const hidden = jest.spyOn(document, 'hidden', 'get').mockReturnValue(true);
  const ring = (ms) => checkDueReminders({ tasks: [task({ reminderDateTime: at(ms) })], folders }).length;
  expect([ring(-1000), ring(-60_000)]).toEqual([0, 1]);
  hidden.mockRestore();
});

test('typed text is searched as it is', () => {
  for (const text of ['c++', '(', '[a', '\\', 'a.b*', '$^']) {
    expect(`x ${text} y`.split(new RegExp(`(${escapeRegExp(text)})`, 'gi'))).toEqual(['x ', text, ' y']);
  }
});

import { rebaseDraft } from '../utils/rebaseDraft';

// Each openTab() is a separate copy of the app, like a second browser tab.
const openTab = () => {
  let tab;
  jest.isolateModules(() => {
    tab = {
      ...require('../utils/redux/store'),
      tasks: require('../utils/redux/taskSlice'),
      notes: require('../utils/redux/notesSlice'),
      bookmarks: require('../utils/redux/bookmarkSlice'),
      settings: require('../utils/redux/settingsSlice'),
    };
  });
  return tab;
};
const saved = (key) => JSON.parse(localStorage.getItem(key));
const ids = (items) => items.map(i => i.id).sort();
const task = (id, extra) => ({ id, title: id, folder: 'today', originalFolder: 'today', completed: false, reminderDateTime: '2030-01-01T10:00', ...extra });
const note = (id) => ({ id, heading: id, content: '', tags: [], starred: false, type: 'note' });
const bookmark = (id) => ({ id, title: id, url: `https://${id}.example`, tags: [], folder: null, starred: false });

beforeEach(() => localStorage.clear());

test('changes made in two open tabs are all kept', () => {
  localStorage.setItem('bookmarkManager', JSON.stringify({ folders: [], bookmarks: [bookmark('x'), bookmark('y')] }));
  const [a, b] = [openTab(), openTab()];
  a.store.dispatch(a.tasks.addTask(task('1')));
  b.store.dispatch(b.tasks.addTask(task('2')));
  a.store.dispatch(a.tasks.addFolder({ id: 'L', title: 'List', count: 0, isDefault: false }));
  b.store.dispatch(b.tasks.addTask(task('3')));
  expect(ids(saved('tasks'))).toEqual(['1', '2', '3']);
  expect(ids(saved('taskFolders'))).toEqual(['L']);

  a.store.dispatch(a.notes.addNote(note('n1')));
  b.store.dispatch(b.notes.addNote(note('n2')));
  expect(ids(saved('notesManager'))).toEqual(['n1', 'n2']);

  a.store.dispatch(a.bookmarks.deleteBookmark('x'));
  b.store.dispatch(b.bookmarks.deleteBookmark('y'));
  expect(saved('bookmarkManager').bookmarks).toEqual([]);

  a.store.dispatch(a.settings.updateUserInfo({ userName: 'Ann', userRole: 'dev', userPortfolioUrl: '' }));
  b.store.dispatch(b.settings.updateTheme('light'));
  expect(saved('settings').userName).toBe('Ann');
});

test('another tab shows a change without a reload', () => {
  const [a, b] = [openTab(), openTab()];
  a.store.dispatch(a.tasks.addTask(task('1')));
  window.dispatchEvent(new Event('storage'));
  expect(ids(b.store.getState().tasks.tasks)).toEqual(['1']);
});

test('a note deleted in one tab while edited in the other keeps the edit', () => {
  localStorage.setItem('notesManager', JSON.stringify([note('n')]));
  const [a, b] = [openTab(), openTab()];
  a.store.dispatch(a.notes.deleteNote('n'));
  b.store.dispatch(b.notes.setSelectedNote(note('n')));
  b.store.dispatch(b.notes.updateNote({ id: 'n', content: 'long text' }));
  expect(saved('notesManager')).toEqual([{ ...note('n'), content: 'long text' }]);
});

test('saving a note keeps a star added in another tab', () => {
  localStorage.setItem('notesManager', JSON.stringify([note('n')]));
  const [a, b] = [openTab(), openTab()];
  a.store.dispatch(a.notes.setSelectedNote(note('n')));
  b.store.dispatch(b.notes.toggleStarred('n'));
  a.store.dispatch(a.notes.updateNote({ id: 'n', content: 'new text' }));
  expect(saved('notesManager')).toEqual([{ ...note('n'), content: 'new text', starred: true }]);
});

test('settings being typed survive a change from another tab', () => {
  const row = (name) => ({ name, url: `https://${name}.example` });
  const before = { userName: 'Ann', theme: 'dark', socialProfiles: { github: 'g', linkedin: 'l' }, bookmarks: [row('a'), row('b'), row('c')] };
  const draft = { ...before, userName: 'Anna', socialProfiles: { github: 'g', linkedin: 'typed' }, bookmarks: [row('a2'), row('b'), row('c'), row('')] };
  const after = { ...before, theme: 'light', socialProfiles: { github: 'saved', linkedin: 'l' }, bookmarks: [row('a'), row('b'), row('d')] };
  expect(rebaseDraft(draft, before, after)).toEqual({
    userName: 'Anna',
    theme: 'light',
    socialProfiles: { github: 'saved', linkedin: 'typed' },
    bookmarks: [row('a2'), row('b'), row(''), row('d')],
  });
  expect(rebaseDraft(before, before, after)).toBe(after);
});

test('favourites edited in two tabs are merged row by row', () => {
  const row = (name, url = name) => ({ name, url });
  const [a, b, c] = ['a', 'b', 'c'].map(name => row(name));
  const cases = [
    // [what, draft, before, after, expected]
    ['name here, link there', [row('A', 'a'), b], [a, b], [row('a', 'a2'), b], [row('A', 'a2'), b]],
    ['same field in both: what is being typed stays', [row('A', 'a')], [a], [row('AA', 'a')], [row('A', 'a')]],
    ['different rows', [row('A', 'a'), b, c], [a, b, c], [a, b, row('c', 'c2')], [row('A', 'a'), b, row('c', 'c2')]],
    ['edited here, an earlier row removed there', [a, b, row('C', 'c')], [a, b, c], [b, c], [b, row('C', 'c')]],
    ['edited here, the same row removed there', [row('A', 'a'), b], [a, b], [b], [row('A', 'a'), b]],
    ['removed here, edited there: the edit wins', [b], [a, b], [row('A', 'a'), b], [b, row('A', 'a')]],
    ['removed here, untouched there', [b], [a, b], [a, b, c], [b, c]],
    ['a different link in each tab: both stay', [row('a', '1')], [a], [row('a', '2')], [row('a', '1'), row('a', '2')]],
    ['same names, first removed in both, the other relinked there', [row('n', '2')], [row('n', '1'), row('n', '2')], [row('n', '3')], [row('n', '3')]],
    ['same names, first removed in both, the other renamed here', [row('N', '2')], [row('n', '1'), row('n', '2')], [row('n', '3')], [row('N', '2'), row('n', '3')]],
    ['added in both', [a, row('x')], [a], [a, row('y')], [a, row('x'), row('y')]],
    ['the same one added in both', [a, row('x')], [a], [a, row('x')], [a, row('x')]],
    ['blank new row here, link changed there', [a, row('')], [a], [row('a', 'a2')], [row('a', 'a2'), row('')]],
    ['two rows with the same name', [row('n', '1'), row('N', '2')], [row('n', '1'), row('n', '2')], [row('n', '1b'), row('n', '2')], [row('n', '1b'), row('N', '2')]],
  ];
  for (const [what, draft, before, after, expected] of cases) {
    expect([what, rebaseDraft(draft, before, after)]).toEqual([what, expected]);
  }
});

test('opening the app changes no saved task, note or bookmark', () => {
  const data = {
    tasks: [task('1', { folder: 'gone' })],
    taskFolders: [{ id: 'L', title: 'List', count: 4, isDefault: false }],
    notesManager: [note('n')],
    bookmarkManager: { folders: [], bookmarks: [bookmark('x')] },
  };
  for (const [key, value] of Object.entries(data)) localStorage.setItem(key, JSON.stringify(value));
  openTab();
  for (const [key, value] of Object.entries(data)) expect(saved(key)).toEqual(value);
});

test('a finished task goes back to its list, or to Today when the list is gone', () => {
  localStorage.setItem('taskFolders', JSON.stringify([{ id: 'L', title: 'List', count: 0, isDefault: false }]));
  localStorage.setItem('tasks', JSON.stringify([task('1', { folder: 'L', originalFolder: 'L' })]));
  const { store, tasks } = openTab();
  const folder = () => store.getState().tasks.tasks[0].folder;
  store.dispatch(tasks.toggleTask('1'));
  expect(folder()).toBe('archive');
  store.dispatch(tasks.toggleTask('1'));
  expect(folder()).toBe('L');
  store.dispatch(tasks.toggleTask('1'));
  store.dispatch(tasks.deleteFolder('L'));
  store.dispatch(tasks.toggleTask('1'));
  expect(folder()).toBe('today');
});

test('clearing Archive keeps every task that is not shown there', () => {
  localStorage.setItem('tasks', JSON.stringify([task('open'), task('done', { completed: true, folder: 'archive' }), task('lost', { folder: 'gone' })]));
  const { store, tasks } = openTab();
  store.dispatch(tasks.clearArchive());
  expect(ids(saved('tasks'))).toEqual(['open']);
});

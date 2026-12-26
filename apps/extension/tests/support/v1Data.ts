const json = JSON.stringify;

/** A v1 localStorage that fails the test if anything tries to change it. */
export const frozenV1 = (values: Record<string, string>) =>
  new Proxy(
    { getItem: (k: string) => values[k] ?? null },
    {
      get: (t, k) => {
        if (k === 'getItem') return t.getItem;
        throw new Error(`v1 storage was touched: ${String(k)}`);
      },
    },
  );

const task = (id: string, over = {}) => ({
  id,
  title: `Task ${id}`,
  reminderDateTime: '2026-12-24T18:00',
  folder: 'today',
  dateAdded: 1000,
  completed: false,
  originalFolder: 'today',
  reminderSent: false,
  ...over,
});

// Written the way 1.6.0 writes them.
export const fullV1 = {
  version_info: '1.5.0',
  bookmarkViewMode: 'grid',
  settings: json({
    userName: 'Asha',
    userRole: 'designer',
    userPortfolioUrl: 'https://asha.dev',
    theme: 'cyber_neon',
    searchEngine: 'DuckDuckGo',
    weatherLocation: 'Pune',
    hideSeconds: true,
    use12Hour: true,
    socialProfiles: { linkedin: 'https://www.linkedin.com/', github: 'https://github.com/asha', twitter: '' },
    bookmarks: [
      { url: 'https://a.com', name: 'A' },
      { url: 'https://b.com', name: 'B' },
    ],
  }),
  bookmarkManager: json({
    folders: [{ id: 'f1', title: 'Dev', count: 2 }],
    bookmarks: [
      {
        id: 'k1',
        title: 'MDN',
        url: 'https://mdn.dev',
        tags: ['docs', 'web'],
        folder: 'f1',
        starred: true,
        dateAdded: 5,
      },
      { id: 'k2', title: 'Orphan', url: 'https://o.com', tags: [], folder: 'gone', starred: false },
    ],
  }),
  taskFolders: json([{ id: 'L1', title: 'Work', count: 1, isDefault: false }]),
  tasks: json([
    task('due'),
    task('late', { reminderDateTime: '2026-12-20T09:00' }),
    task('work', { folder: 'L1', reminderDateTime: '2026-12-28T09:00' }),
    task('ghost', {
      reminderDateTime: '2026-12-28T09:00',
      folder: 'archive',
      previousFolder: 'deleted',
      originalFolder: 'deleted',
    }),
    task('done', { folder: 'archive', previousFolder: 'L1', completed: true, completedDate: 777 }),
  ]),
  notesManager: json([
    {
      id: 'n1',
      heading: 'Plan',
      content: '# Hi',
      tags: ['x'],
      timestamp: '2026-01-02T03:04:05.000Z',
      starred: true,
      type: 'markdown',
    },
    {
      id: 'n2',
      heading: 'Code',
      content: 'a && b',
      tags: ['y'],
      timestamp: 'bad date',
      starred: false,
      type: 'snippet',
    },
  ]),
};

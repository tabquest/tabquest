import { describe, expect, it } from 'vitest';
import { convertV1, V1_DATA_KEYS } from '../src/migration/v1';
import { migrateV1, RAW_KEY } from '../src/migration/run';
import { memoryArea } from '../src/storage/area';
import { Db, type Lock } from '../src/storage/db';

const NOW = new Date('2026-12-24T12:00:00').getTime();
const makeLock = (): Lock => {
  let tail: Promise<unknown> = Promise.resolve();
  return (work) => {
    const run = tail.then(work, work);
    tail = run.catch(() => {});
    return run as never;
  };
};
/** A v1 localStorage that fails the test if anything tries to change it. */
const frozen = (values: Record<string, string>) =>
  new Proxy(
    { getItem: (k: string) => values[k] ?? null },
    {
      get: (t, k) => {
        if (k === 'getItem') return t.getItem;
        throw new Error(`v1 storage was touched: ${String(k)}`);
      },
    },
  );
const j = JSON.stringify;
const task = (id: string, over = {}) => ({
  id, title: `Task ${id}`, reminderDateTime: '2026-12-24T18:00', folder: 'today', dateAdded: 1000,
  completed: false, originalFolder: 'today', reminderSent: false, ...over,
});

// Written the way 1.6.0 writes them.
const full = {
  version_info: '1.5.0',
  bookmarkViewMode: 'grid',
  settings: j({
    userName: 'Asha', userRole: 'designer', userPortfolioUrl: 'https://asha.dev', theme: 'cyber_neon',
    searchEngine: 'DuckDuckGo', weatherLocation: 'Pune', hideSeconds: true, use12Hour: true,
    socialProfiles: { linkedin: 'https://www.linkedin.com/', github: 'https://github.com/asha', twitter: '' },
    bookmarks: [{ url: 'https://a.com', name: 'A' }, { url: 'https://b.com', name: 'B' }],
  }),
  bookmarkManager: j({
    folders: [{ id: 'f1', title: 'Dev', count: 2 }],
    bookmarks: [
      { id: 'k1', title: 'MDN', url: 'https://mdn.dev', tags: ['docs', 'web'], folder: 'f1', starred: true, dateAdded: 5 },
      { id: 'k2', title: 'Orphan', url: 'https://o.com', tags: [], folder: 'gone', starred: false },
    ],
  }),
  taskFolders: j([{ id: 'L1', title: 'Work', count: 1, isDefault: false }]),
  tasks: j([
    task('due'),
    task('late', { reminderDateTime: '2026-12-20T09:00' }),
    task('work', { folder: 'L1', reminderDateTime: '2026-12-28T09:00' }),
    task('ghost', { reminderDateTime: '2026-12-28T09:00', folder: 'archive', previousFolder: 'deleted', originalFolder: 'deleted' }),
    task('done', { folder: 'archive', previousFolder: 'L1', completed: true, completedDate: 777 }),
  ]),
  notesManager: j([
    { id: 'n1', heading: 'Plan', content: '# Hi', tags: ['x'], timestamp: '2026-01-02T03:04:05.000Z', starred: true, type: 'markdown' },
    { id: 'n2', heading: 'Code', content: 'a && b', tags: ['y'], timestamp: 'bad date', starred: false, type: 'snippet' },
  ]),
};

describe('convertV1', () => {
  const c = convertV1(full, NOW);

  it('moves every item', () => {
    expect(c.report).toMatchObject({
      moved: { bookmarks: 2, notes: 2, tasks: 5, favourites: 2 }, failed: [], skipped: 0,
    });
  });
  it('brings back tasks v1 had hidden', () => {
    expect(c.report.rescued).toBe(2);
    const by = Object.fromEntries(c.records.task.map((t) => [t.id, t]));
    expect(by.ghost).toMatchObject({ listId: null, doneAt: null });
    expect(by.late).toMatchObject({ listId: null, due: '2026-12-20T09:00', reminded: true });
    expect(by.due).toMatchObject({ reminded: false });
    expect(by.done).toMatchObject({ listId: 'L1', doneAt: 777 });
  });
  it('keeps stars, folders, tags, dates and note types', () => {
    expect(c.records.link[0]).toMatchObject({ id: 'k1', pinned: true, collectionId: 'f1', tags: ['docs', 'web'], createdAt: 5 });
    expect(c.records.link[1]!.collectionId).toBeNull();
    expect(c.records.note.map((n) => n.kind)).toEqual(['markdown', 'snippet']);
    expect(c.records.note[0]).toMatchObject({ title: 'Plan', body: '# Hi', pinned: true, createdAt: Date.parse('2026-01-02T03:04:05Z') });
    expect(c.records.note[1]!.createdAt).toBe(NOW);
  });
  it('keeps chosen settings and drops placeholder ones', () => {
    expect(c.settings).toMatchObject({
      name: 'Asha', engine: 'DuckDuckGo', city: 'Pune', use12Hour: true, showSeconds: false, linkView: 'grid',
      showProfile: true, profile: { role: 'designer', socials: { github: 'https://github.com/asha' } },
    });
    const d = convertV1({ settings: j({ userName: 'user_name', userRole: 'developer' }) }, NOW);
    expect(d.settings).toMatchObject({ name: '', showProfile: false });
  });
  it('keeps the favourites someone saw if they never opened Settings', () => {
    expect(convertV1({ version_info: '1.5.0' }, NOW).records.dock).toHaveLength(6);
    expect(convertV1({ settings: j({ bookmarks: [] }) }, NOW).records.dock).toHaveLength(0);
  });
  it('picks up the oldest bookmark format without duplicating', () => {
    const old = convertV1({
      bookmarkManager: j({ folders: [], bookmarks: [{ id: '1', title: 'New copy', url: 'https://x.com', tags: [] }] }),
      bookmarks: j([{ id: '1', title: 'Old copy', url: 'https://x.com', tags: [] }, { id: '2', title: 'Left behind', url: 'https://y.com', folder: 'z' }]),
      folders: j([{ id: 'favorites', title: 'Favorites', isDefault: true }, { id: 'z', title: 'Zed' }]),
    }, NOW);
    expect(old.records.link.map((l) => l.title)).toEqual(['New copy', 'Left behind']);
    expect(old.records.collection.map((x) => x.title)).toEqual(['Zed']);
    expect(old.records.link[1]!.collectionId).toBe('z');
  });
  it('never drops items that share an id', () => {
    const d = convertV1({ notesManager: j([{ id: '1', content: 'a' }, { id: '1', content: 'b' }, { content: 'c' }]) }, NOW);
    expect(new Set(d.records.note.map((n) => n.id)).size).toBe(3);
  });
  it.each(V1_DATA_KEYS.filter((k) => k !== 'bookmarkViewMode'))('a damaged %s does not stop the rest', (key) => {
    for (const bad of ['{bad', '"text"', '42']) {
      const d = convertV1({ ...full, [key]: bad }, NOW);
      expect(d.report.failed).toEqual([key]);
      const total = Object.values(d.report.moved).reduce((a, b) => a + b);
      expect(total).toBeGreaterThanOrEqual(6);
    }
  });
  it('survives nonsense inside a list', () => {
    const d = convertV1({ tasks: j([null, 'x', 7, {}]), notesManager: j([{ tags: null, content: 5 }]), bookmarks: j([{ title: 'no url' }]) }, NOW);
    expect(d.report).toMatchObject({ skipped: 4, failed: [] });
    expect(d.records.task).toHaveLength(1);
    expect(d.records.note[0]!.body).toBe('5');
  });
});

describe('migrateV1', () => {
  it('writes v2 records, a raw copy, and never touches v1', async () => {
    const area = memoryArea();
    const report = await migrateV1(area, frozen(full), makeLock(), NOW);
    expect(report).toMatchObject({ fromV1: true, seen: false });
    expect((area.items[RAW_KEY] as { values: unknown }).values).toEqual(full);
    const s = await new Db(area, makeLock()).load();
    expect(s.unreadable).toEqual([]);
    expect([s.link, s.note, s.task, s.dock].map((x) => Object.keys(x).length)).toEqual([2, 2, 5, 2]);
  });
  it('running twice, or in two tabs at once, changes nothing', async () => {
    const area = memoryArea();
    const lock = makeLock();
    await Promise.all([migrateV1(area, frozen(full), lock, NOW), migrateV1(area, frozen(full), lock, NOW + 5)]);
    const first = structuredClone(area.items);
    await migrateV1(area, frozen(full), lock, NOW + 9);
    expect(area.items).toEqual(first);
  });
  it('does not bring back something deleted in v2', async () => {
    const area = memoryArea();
    await migrateV1(area, frozen(full), makeLock(), NOW);
    await area.remove(['note:n1']);
    await migrateV1(area, frozen(full), makeLock(), NOW);
    expect(area.items['note:n1']).toBeUndefined();
  });
  it('is not marked done when a write fails, and finishes on the next try', async () => {
    const area = memoryArea();
    const set = area.set;
    let calls = 0;
    area.set = async (items) => {
      if (++calls === 2) throw new Error('quota');
      return set(items);
    };
    await expect(migrateV1(area, frozen(full), makeLock(), NOW)).rejects.toThrow('quota');
    expect(area.items.meta).toBeUndefined();
    await migrateV1(area, frozen(full), makeLock(), NOW);
    expect(Object.keys(area.items).filter((k) => k.startsWith('task:'))).toHaveLength(5);
  });
  it('notices when the store silently loses an item', async () => {
    const area = memoryArea();
    const set = area.set;
    area.set = async (items) => {
      const { 'note:n1': _lost, ...rest } = items;
      return set(rest);
    };
    await expect(migrateV1(area, frozen(full), makeLock(), NOW)).rejects.toThrow('1 items');
    expect(area.items.meta).toBeUndefined();
  });
  it('a fresh install gets no v1 leftovers', async () => {
    const area = memoryArea();
    expect(await migrateV1(area, frozen({}), makeLock(), NOW)).toMatchObject({ fromV1: false, seen: true });
    expect(Object.keys(area.items)).toEqual(['meta']);
  });
});

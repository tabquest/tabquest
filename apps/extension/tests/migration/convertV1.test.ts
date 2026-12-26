import { describe, expect, it } from 'vitest';
import { convertV1, V1_DATA_KEYS } from '@/migration/convertV1';
import { fullV1 } from '../support/v1Data';

const json = JSON.stringify;
const NOW = new Date('2026-12-24T12:00:00').getTime();

describe('convertV1', () => {
  const c = convertV1(fullV1, NOW);

  it('moves every item', () => {
    expect(c.report).toMatchObject({
      moved: { bookmarks: 2, notes: 2, tasks: 5, favourites: 2 },
      failed: [],
      skipped: 0,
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
  it('does not claim to bring back tasks that 1.6.1 already showed', () => {
    const from = (version: string) => convertV1({ ...fullV1, version_info: version }, NOW);
    expect(from('1.6.0').report.rescued).toBe(2);
    expect(from('1.6.1').report.rescued).toBe(0);
    expect(from('1.10.0').report.rescued).toBe(0);
    expect(from('1.6.1').records.task).toEqual(c.records.task);
  });
  it('keeps stars, folders, tags, dates and note types', () => {
    expect(c.records.link[0]).toMatchObject({
      id: 'k1',
      pinned: true,
      collectionId: 'f1',
      tags: ['docs', 'web'],
      createdAt: 5,
    });
    expect(c.records.link[1]!.collectionId).toBeNull();
    expect(c.records.note.map((n) => n.kind)).toEqual(['markdown', 'snippet']);
    expect(c.records.note[0]).toMatchObject({
      title: 'Plan',
      body: '# Hi',
      pinned: true,
      createdAt: Date.parse('2026-01-02T03:04:05Z'),
    });
    expect(c.records.note[1]!.createdAt).toBe(NOW);
  });
  it('keeps chosen settings and drops placeholder ones', () => {
    expect(c.settings).toMatchObject({
      name: 'Asha',
      engine: 'DuckDuckGo',
      city: 'Pune',
      use12Hour: true,
      showSeconds: false,
      linkView: 'grid',
      showProfile: true,
      profile: { role: 'designer', socials: { github: 'https://github.com/asha' } },
    });
    const d = convertV1({ settings: json({ userName: 'user_name', userRole: 'developer' }) }, NOW);
    expect(d.settings).toMatchObject({ name: '', showProfile: false });
  });
  it('keeps the favourites someone saw if they never opened Settings', () => {
    expect(convertV1({ version_info: '1.5.0' }, NOW).records.dock).toHaveLength(6);
    expect(convertV1({ settings: json({ bookmarks: [] }) }, NOW).records.dock).toHaveLength(0);
  });
  it('picks up the oldest bookmark format without duplicating', () => {
    const old = convertV1(
      {
        bookmarkManager: json({
          folders: [],
          bookmarks: [{ id: '1', title: 'New copy', url: 'https://x.com', tags: [] }],
        }),
        bookmarks: json([
          { id: '1', title: 'Old copy', url: 'https://x.com', tags: [] },
          { id: '2', title: 'Left behind', url: 'https://y.com', folder: 'z' },
        ]),
        folders: json([
          { id: 'favorites', title: 'Favorites', isDefault: true },
          { id: 'z', title: 'Zed' },
        ]),
      },
      NOW,
    );
    expect(old.records.link.map((l) => l.title)).toEqual(['New copy', 'Left behind']);
    expect(old.records.collection.map((x) => x.title)).toEqual(['Zed']);
    expect(old.records.link[1]!.collectionId).toBe('z');
  });
  it('never drops items that share an id', () => {
    const d = convertV1(
      { notesManager: json([{ id: '1', content: 'a' }, { id: '1', content: 'b' }, { content: 'c' }]) },
      NOW,
    );
    expect(new Set(d.records.note.map((n) => n.id)).size).toBe(3);
  });
  it.each(V1_DATA_KEYS.filter((k) => k !== 'bookmarkViewMode'))(
    'a damaged %s does not stop the rest',
    (key) => {
      for (const bad of ['{bad', '"text"', '42']) {
        const d = convertV1({ ...fullV1, [key]: bad }, NOW);
        expect(d.report.failed).toEqual([key]);
        const total = Object.values(d.report.moved).reduce((a, b) => a + b);
        expect(total).toBeGreaterThanOrEqual(6);
      }
    },
  );
  it('survives nonsense inside a list', () => {
    const d = convertV1(
      {
        tasks: json([null, 'x', 7, {}]),
        notesManager: json([{ tags: null, content: 5 }]),
        bookmarks: json([{ title: 'no url' }]),
      },
      NOW,
    );
    expect(d.report).toMatchObject({ skipped: 4, failed: [] });
    expect(d.records.task).toHaveLength(1);
    expect(d.records.note[0]!.body).toBe('5');
  });
});

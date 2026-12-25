import { expect, it } from 'vitest';
import { parseMeta } from '@/storage/validation';

const report = {
  at: 5,
  fromV1: true,
  moved: { bookmarks: 1, notes: 2, tasks: 3, favourites: 4 },
  rescued: 1,
  failed: ['tasks'],
  skipped: 2,
  seen: true,
};

it('reads a saved migration report back unchanged, with fields from a newer version', () => {
  const meta = { schema: 2, migration: { ...report, future: 1 }, welcomed: true, later: 'x' };
  expect(parseMeta(meta)).toEqual(meta);
});

it('a damaged report can still be shown, and still counts as moved', () => {
  expect(parseMeta({ migration: { at: 'x', failed: 7 } }).migration).toEqual({
    at: 0,
    fromV1: false,
    moved: { bookmarks: 0, notes: 0, tasks: 0, favourites: 0 },
    rescued: 0,
    failed: [],
    skipped: 0,
    seen: false,
  });
  expect(parseMeta(undefined).migration).toBeNull();
});

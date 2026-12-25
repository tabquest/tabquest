import { expect, it } from 'vitest';
import { FEATURES, isNewFeature, markFeatureUsed, noteNewFeatures } from '@/domain/newFeatures';
import { openTestDatabase } from '../support/testDatabase';

const DAY = 24 * 60 * 60 * 1000;
const NOW = 1_800_000_000_000;
const [feature] = FEATURES;

const report = (fromV1: boolean) => ({
  at: 1,
  fromV1,
  moved: { bookmarks: 0, notes: 0, tasks: 0, favourites: 0 },
  rescued: 0,
  failed: [],
  skipped: 0,
  seen: false,
});
const openWith = (meta: object) => openTestDatabase({ meta: { schema: 2, welcomed: true, ...meta } });

it('marks a feature for seven days after a v1 person first sees it', async () => {
  const { db } = await openWith({ migration: report(true) });
  await db.update(noteNewFeatures(NOW));
  await db.update(noteNewFeatures(NOW + 3 * DAY)); // Opening the page again must not restart the week.
  const { meta } = db.getState();
  expect(isNewFeature(meta, feature, NOW + 7 * DAY - 1)).toBe(true);
  expect(isNewFeature(meta, feature, NOW + 7 * DAY)).toBe(false);
});

it('marks nothing on a new install', async () => {
  const { db } = await openWith({ migration: report(false) });
  await db.update(noteNewFeatures(NOW));
  expect(isNewFeature(db.getState().meta, feature, NOW)).toBe(false);
});

it('marks a feature that ships after the install, and keeps the ones already used unmarked', async () => {
  const [, later] = FEATURES;
  const { db } = await openWith({ migration: report(false), features: { [feature]: 0 } });
  await db.update(noteNewFeatures(NOW));
  expect(isNewFeature(db.getState().meta, later, NOW)).toBe(true);
  expect(isNewFeature(db.getState().meta, feature, NOW)).toBe(false);
});

it('stops as soon as the feature is used', async () => {
  const { db } = await openWith({ migration: report(true) });
  await db.update(noteNewFeatures());
  await db.update(markFeatureUsed(feature));
  expect(isNewFeature(db.getState().meta, feature)).toBe(false);
});

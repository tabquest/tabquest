import type { Change, Decide } from '@/storage/database';
import type { Meta } from '@/storage/records';

/**
 * Things that carry a "New" mark. Shipping something people should notice? Add a name here and put
 * `<NewMark feature="…" />` beside it. Never reuse a name. Old ones may be deleted at any time.
 */
export const FEATURES = ['week', 'library'] as const;
export type Feature = (typeof FEATURES)[number];

const NEW_FOR_MS = 7 * 24 * 60 * 60 * 1000;
/** Stored instead of a time when there is nothing to point out. */
const NOT_NEW = 0;

/** On a new install everything is new, so nothing is marked. */
const isNewInstall = ({ features, migration }: Meta) => features === undefined && !migration?.fromV1;

/** Starts the week for every feature this person has not met yet. */
export const noteNewFeatures =
  (now = Date.now()): Decide =>
  ({ meta }): Change | null => {
    const unknown = FEATURES.filter((feature) => meta.features?.[feature] === undefined);
    if (!unknown.length) return null;
    const firstShown = isNewInstall(meta) ? NOT_NEW : now;
    const added = Object.fromEntries(unknown.map((feature) => [feature, firstShown]));
    return { meta: { ...meta, features: { ...meta.features, ...added } } };
  };

export const isNewFeature = ({ features }: Meta, feature: Feature, now = Date.now()): boolean =>
  now - (features?.[feature] ?? NOT_NEW) < NEW_FOR_MS;

/** They used it, so it is not news any more. */
export const markFeatureUsed =
  (feature: Feature): Decide =>
  ({ meta }) =>
    isNewFeature(meta, feature)
      ? { meta: { ...meta, features: { ...meta.features, [feature]: NOT_NEW } } }
      : null;

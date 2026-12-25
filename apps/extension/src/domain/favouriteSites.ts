import type { AppState, Decide } from '@/storage/database';
import { newRecordBase } from '@/storage/identity';
import type { DockItem } from '@/storage/records';

export const STARTER_SITES = [
  { name: 'Gmail', url: 'https://mail.google.com' },
  { name: 'Calendar', url: 'https://calendar.google.com' },
  { name: 'Drive', url: 'https://drive.google.com' },
  { name: 'GitHub', url: 'https://github.com' },
  { name: 'YouTube', url: 'https://youtube.com' },
];

/** Every install gets the same ids, and time 0 until a person changes one, so a restored backup always wins. */
export const starterSites = (): DockItem[] =>
  STARTER_SITES.map((site, rank) => ({
    id: `starter-${site.name.toLowerCase()}`,
    createdAt: 0,
    updatedAt: 0,
    ...site,
    rank,
  }));

const STARTER_IDS = new Set(starterSites().map((site) => site.id));

export const isUntouchedStarter = (site: DockItem): boolean =>
  STARTER_IDS.has(site.id) && site.updatedAt === 0;

export const favouriteSites = (state: AppState): DockItem[] =>
  Object.values(state.dock).sort((a, b) => a.rank - b.rank);

export const addFavouriteSite =
  (name: string, url: string): Decide =>
  (state) => ({
    put: { dock: [{ ...newRecordBase(), name, url, rank: (favouriteSites(state).at(-1)?.rank ?? -1) + 1 }] },
  });

export const editFavouriteSite =
  (id: string, edit: Partial<Pick<DockItem, 'name' | 'url'>>): Decide =>
  (state) => {
    const site = state.dock[id];
    return site ? { put: { dock: [{ ...site, ...edit }] } } : null;
  };

export const moveFavouriteSite =
  (id: string, index: number): Decide =>
  (state) => {
    const site = state.dock[id];
    if (!site) return null;
    const sites = favouriteSites(state).filter((other) => other.id !== id);
    sites.splice(index, 0, site);
    return { put: { dock: sites.map((other, rank) => ({ ...other, rank })) } };
  };

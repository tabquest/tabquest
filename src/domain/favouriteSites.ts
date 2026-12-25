import type { AppState, Decide } from '@/storage/database';
import { newRecordBase } from '@/storage/identity';
import type { DockItem } from '@/storage/records';

export const favouriteSites = (state: AppState): DockItem[] =>
  Object.values(state.dock).sort((a, b) => a.rank - b.rank);

export const addFavouriteSite =
  (name: string, url: string): Decide =>
  (state) => ({
    put: { dock: [{ ...newRecordBase(), name, url, rank: (favouriteSites(state).at(-1)?.rank ?? -1) + 1 }] },
  });

export const moveFavouriteSite =
  (id: string, index: number): Decide =>
  (state) => {
    const site = state.dock[id];
    if (!site) return null;
    const sites = favouriteSites(state).filter((other) => other.id !== id);
    sites.splice(index, 0, site);
    return { put: { dock: sites.map((other, rank) => ({ ...other, rank })) } };
  };

import { useSyncExternalStore } from 'react';
import type { AppState } from './database';
import { db } from './store';

/** Everything saved, kept up to date with every tab. */
export const useAppState = (): AppState => useSyncExternalStore(db.subscribe, db.getState);

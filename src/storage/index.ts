import { useSyncExternalStore } from 'react';
import { openArea } from './area';
import { Db, type State } from './db';

export const db = new Db(openArea());
export const useDb = (): State => useSyncExternalStore(db.subscribe, db.getState);

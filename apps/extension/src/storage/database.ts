import type { StorageArea, StoredItems } from './area';
import { parseRecordKey, recordKey } from './recordKeys';
import {
  type Focus,
  type Meta,
  RECORD_KINDS,
  type RecordKind,
  type RecordMap,
  type Settings,
} from './records';
import { parseFocus, parseMeta, parseRecord, parseSettings } from './validation';

export type RecordTables = { [K in RecordKind]: Record<string, RecordMap[K]> };

export interface AppState extends RecordTables {
  settings: Settings;
  focus: Focus | null;
  meta: Meta;
  /** Keys whose stored value failed its check. Left exactly as they are. */
  unreadable: string[];
}

export interface Change {
  put?: { [K in RecordKind]?: RecordMap[K][] };
  remove?: { [K in RecordKind]?: string[] };
  settings?: Settings;
  focus?: Focus | null;
  meta?: Meta;
  /** For a restore: records keep the time they were last edited, not the time they were restored. */
  keepTimes?: boolean;
}

/** Gets fresh data and returns what to change, or null for nothing. */
export type Decide = (state: AppState) => Change | null;

export type Lock = <T>(work: () => Promise<T>) => Promise<T>;

/** One queue across every tab and the background worker. */
export const webLock: Lock = async (work) => await navigator.locks.request('tq2-write', work);

const emptyTables = (): RecordTables => ({
  quest: {},
  task: {},
  list: {},
  collection: {},
  link: {},
  note: {},
  dock: {},
});

/**
 * An item whose list or collection is gone or damaged is shown without one. Otherwise no screen would show it.
 * Only in memory: on disk it still knows its list, in case that comes back from a backup.
 */
const showItemsWithoutGroup = ({ task, list, link, collection }: RecordTables): void => {
  for (const item of Object.values(task))
    if (item.listId && !list[item.listId]) task[item.id] = { ...item, listId: null };
  for (const item of Object.values(link))
    if (item.collectionId && !collection[item.collectionId]) link[item.id] = { ...item, collectionId: null };
};

const readState = (items: StoredItems): AppState => {
  const state: AppState = {
    ...emptyTables(),
    settings: parseSettings(items.settings),
    focus: parseFocus(items.focus),
    meta: parseMeta(items.meta),
    unreadable: [],
  };
  const readRecord = <K extends RecordKind>(kind: K, id: string, value: unknown): boolean => {
    const record = parseRecord(kind, id, value);
    if (record) (state[kind] as Record<string, RecordMap[K]>)[id] = record;
    return record !== null;
  };
  for (const [key, value] of Object.entries(items)) {
    const parsed = parseRecordKey(key);
    if (parsed && !readRecord(parsed.kind, parsed.id, value)) state.unreadable.push(key);
  }
  showItemsWithoutGroup(state);
  return state;
};

/** Turns a change into the storage keys to write and the keys to delete. */
const toStorageWrites = (change: Change, state: AppState): { set: StoredItems; remove: string[] } => {
  const set: StoredItems = {};
  const remove: string[] = [];
  for (const kind of RECORD_KINDS) {
    for (const record of change.put?.[kind] ?? []) {
      const key = recordKey(kind, record.id);
      if (state.unreadable.includes(key)) throw new Error(`Refusing to overwrite unreadable ${key}`);
      set[key] = change.keepTimes ? record : { ...record, updatedAt: Date.now() };
    }
    for (const id of change.remove?.[kind] ?? []) remove.push(recordKey(kind, id));
  }
  if (change.settings) set.settings = change.settings;
  if (change.meta) set.meta = change.meta;
  if (change.focus) set.focus = change.focus;
  if (change.focus === null) remove.push('focus');
  return { set, remove };
};

/**
 * The single door to saved data. Screens read `getState()` and write with `update()`.
 *
 * `update` re-reads storage inside a lock before every write and saves one key per item,
 * so two tabs can never overwrite each other. If the read fails, nothing is written.
 */
export class Database {
  private items: StoredItems = {};
  private state: AppState = readState({});
  private readonly listeners = new Set<() => void>();

  constructor(
    readonly area: StorageArea,
    private readonly lock: Lock = webLock,
  ) {
    area.onChange((changes) => this.absorb(changes));
  }

  getState = (): AppState => this.state;

  subscribe = (listener: () => void): (() => void) => {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  };

  async load(): Promise<AppState> {
    this.replaceItems(await this.area.getAll());
    return this.state;
  }

  async update(decide: Decide): Promise<Change | null> {
    return this.lock(async () => {
      const fresh = readState(await this.area.getAll());
      const change = decide(fresh);
      if (!change) return null;

      const { set, remove } = toStorageWrites(change, fresh);
      if (Object.keys(set).length) await this.area.set(set);
      if (remove.length) await this.area.remove(remove);
      this.absorb({ ...set, ...Object.fromEntries(remove.map((key) => [key, undefined])) });
      return change;
    });
  }

  private absorb(changes: StoredItems): void {
    const next = { ...this.items, ...changes };
    for (const [key, value] of Object.entries(changes)) if (value === undefined) delete next[key];
    this.replaceItems(next);
  }

  private replaceItems(items: StoredItems): void {
    this.items = items;
    this.state = readState(items);
    for (const listener of this.listeners) listener();
  }
}

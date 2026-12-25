import type { Area, Items } from './area';
import {
  KINDS,
  keyOf,
  parseFocus,
  parseMeta,
  parseRecord,
  parseSettings,
  splitKey,
  type Focus,
  type Kind,
  type Meta,
  type Records,
  type Settings,
} from './schema';

export type State = { [K in Kind]: Record<string, Records[K]> } & {
  settings: Settings;
  focus: Focus | null;
  meta: Meta;
  /** Keys whose stored value failed its check. Left exactly as they are. */
  unreadable: string[];
};
export interface Change {
  put?: { [K in Kind]?: Records[K][] };
  remove?: { [K in Kind]?: string[] };
  settings?: Settings;
  focus?: Focus | null;
  meta?: Meta;
  /** For a restore: records keep the time they were last edited, not the time they were restored. */
  keepTimes?: boolean;
}
export type Lock = <T>(work: () => Promise<T>) => Promise<T>;

/** One queue across every tab and the background worker. */
export const webLock: Lock = (work) => navigator.locks.request('tq2-write', work) as never;

const readState = (items: Items): State => {
  const state = {
    ...Object.fromEntries(KINDS.map((k) => [k, {}])),
    settings: parseSettings(items.settings),
    focus: parseFocus(items.focus),
    meta: parseMeta(items.meta),
    unreadable: [],
  } as unknown as State;
  for (const [key, value] of Object.entries(items)) {
    const at = splitKey(key);
    if (!at) continue;
    const record = parseRecord(at[0], at[1], value);
    if (record) (state[at[0]] as Record<string, unknown>)[at[1]] = record;
    else state.unreadable.push(key);
  }
  return state;
};

/**
 * The single door to saved data. Screens read `getState()` and write with `tx()`.
 *
 * `tx` re-reads storage inside a lock before every write and saves one key per item,
 * so two tabs can never overwrite each other. If the read fails, nothing is written.
 */
export class Db {
  private state: State = readState({});
  private listeners = new Set<() => void>();
  private items: Items = {};

  constructor(
    readonly area: Area,
    private lock: Lock = webLock,
  ) {
    area.onChange((changes) => this.absorb(changes));
  }

  getState = (): State => this.state;
  subscribe = (l: () => void): (() => void) => {
    this.listeners.add(l);
    return () => this.listeners.delete(l);
  };

  async load(): Promise<State> {
    this.replace(await this.area.getAll());
    return this.state;
  }

  /** `decide` gets fresh data and returns what to change, or null for nothing. */
  async tx(decide: (state: State) => Change | null): Promise<Change | null> {
    return this.lock(async () => {
      const items = await this.area.getAll();
      const fresh = readState(items);
      const change = decide(fresh);
      if (!change) return null;

      const set: Items = {};
      const gone: string[] = [];
      for (const kind of KINDS) {
        for (const record of change.put?.[kind] ?? []) {
          const key = keyOf(kind, record.id);
          if (fresh.unreadable.includes(key)) throw new Error(`Refusing to overwrite unreadable ${key}`);
          set[key] = change.keepTimes ? record : { ...record, updatedAt: Date.now() };
        }
        for (const id of change.remove?.[kind] ?? []) gone.push(keyOf(kind, id));
      }
      if (change.settings) set.settings = change.settings;
      if (change.meta) set.meta = change.meta;
      if (change.focus) set.focus = change.focus;
      if (change.focus === null) gone.push('focus');

      if (Object.keys(set).length) await this.area.set(set);
      if (gone.length) await this.area.remove(gone);
      this.absorb({ ...set, ...Object.fromEntries(gone.map((k) => [k, undefined])) });
      return change;
    });
  }

  private absorb(changes: Items): void {
    const next = { ...this.items, ...changes };
    for (const [k, v] of Object.entries(changes)) if (v === undefined) delete next[k];
    this.replace(next);
  }

  private replace(items: Items): void {
    this.items = items;
    this.state = readState(items);
    this.listeners.forEach((l) => l());
  }
}

export const newId = (): string => crypto.randomUUID();
export const stamp = (): { id: string; createdAt: number; updatedAt: number } => {
  const now = Date.now();
  return { id: newId(), createdAt: now, updatedAt: now };
};

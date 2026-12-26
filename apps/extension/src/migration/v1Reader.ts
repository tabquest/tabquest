import { isObject, type UnknownObject } from '@/storage/guards';

/** Raw v1 localStorage text by key. */
export type RawV1 = Partial<Record<string, string>>;

/** v1 stored some texts as numbers. */
export const toText = (value: unknown): string => {
  if (typeof value === 'string') return value;
  return typeof value === 'number' ? String(value) : '';
};

export const toTags = (value: unknown): string[] =>
  (Array.isArray(value) ? value.map(toText) : toText(value).split(','))
    .map((tag) => tag.trim())
    .filter(Boolean);

/** Reads v1 keys and notes what could not be read. One damaged key never stops the others. */
export class V1Reader {
  /** Entries with nothing usable in them. */
  skipped = 0;
  private readonly failedKeys = new Set<string>();

  constructor(
    private readonly raw: RawV1,
    readonly now: number,
  ) {}

  get failed(): string[] {
    return [...this.failedKeys];
  }

  /** v1 noted which version last ran. Without a note, it is taken as older. */
  isOlderThan(version: string): boolean {
    const ran = this.raw.version_info ?? '';
    return ran.localeCompare(version, 'en', { numeric: true }) < 0;
  }

  readJson(key: string): unknown {
    const text = this.raw[key];
    if (text === undefined) return undefined;
    try {
      return JSON.parse(text);
    } catch {
      this.failedKeys.add(key);
      return undefined;
    }
  }

  /** Valid JSON of the wrong shape is a failure too: say so instead of dropping it quietly. */
  readObject(key: string): UnknownObject | null {
    const value = this.readJson(key);
    if (isObject(value)) return value;
    if (value !== undefined) this.failedKeys.add(key);
    return null;
  }

  readRows(key: string): UnknownObject[] {
    return this.toRows(key, this.readJson(key));
  }

  /** `key` is where `value` came from, for the report. */
  toRows(key: string, value: unknown): UnknownObject[] {
    if (value === undefined || value === null) return [];
    if (!Array.isArray(value)) {
      this.failedKeys.add(key);
      return [];
    }
    const rows = value.filter(isObject);
    this.skipped += value.length - rows.length;
    return rows;
  }

  toTime(value: unknown): number {
    const time = typeof value === 'string' ? Date.parse(value) : value;
    return typeof time === 'number' && Number.isFinite(time) ? time : this.now;
  }
}

/** Keeps v1 ids. v1 used the clock for ids, so two items can share one: suffix, never drop. */
export const createIdKeeper = () => {
  const used = new Set<string>();
  return (row: UnknownObject, index: number): string => {
    const wanted = toText(row.id) || `v1-${index}`;
    let id = wanted;
    for (let copy = 2; used.has(id); copy++) id = `${wanted}-${copy}`;
    used.add(id);
    return id;
  };
};

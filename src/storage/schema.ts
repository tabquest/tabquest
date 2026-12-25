/**
 * Every stored record, and the check it must pass when read.
 * A record that fails the check is reported as unreadable and is never overwritten.
 * Unknown fields are kept, so a newer version's data survives an older one.
 */
export interface Base {
  id: string;
  createdAt: number;
  updatedAt: number;
}
export interface SavedTab {
  url: string;
  title: string;
}
export interface Step {
  id: string;
  text: string;
  done: boolean;
}
export type QuestStatus = 'active' | 'waiting' | 'done';
export interface Quest extends Base {
  title: string;
  status: QuestStatus;
  /** Lowest rank is the current quest. */
  rank: number;
  tabs: SavedTab[];
  steps: Step[];
  note: string;
  doneAt: number | null;
  resumes: number[];
}
export interface Task extends Base {
  title: string;
  /** null is the Inbox. */
  listId: string | null;
  /** Local time: YYYY-MM-DD or YYYY-MM-DDTHH:mm. */
  due: string | null;
  doneAt: number | null;
  reminded: boolean;
}
export interface List extends Base {
  title: string;
}
export interface Collection extends Base {
  title: string;
}
export interface Link extends Base {
  title: string;
  url: string;
  tags: string[];
  collectionId: string | null;
  pinned: boolean;
}
export type NoteKind = 'note' | 'snippet' | 'markdown';
export interface Note extends Base {
  title: string;
  body: string;
  tags: string[];
  kind: NoteKind;
  pinned: boolean;
}
export interface DockItem extends Base {
  name: string;
  url: string;
  rank: number;
}
export interface Records {
  quest: Quest;
  task: Task;
  list: List;
  collection: Collection;
  link: Link;
  note: Note;
  dock: DockItem;
}
export type Kind = keyof Records;
export const KINDS: Kind[] = ['quest', 'task', 'list', 'collection', 'link', 'note', 'dock'];

export type Scene = 'auto' | 'day' | 'dusk' | 'night';
/** `scene` uses the scene's own colour. */
export const ACCENTS = ['scene', 'cyan', 'pink', 'rose', 'orange'] as const;
export type Accent = (typeof ACCENTS)[number];
export type Engine = 'Google' | 'DuckDuckGo' | 'Bing';
export const SOCIALS = ['linkedin', 'github', 'twitter', 'instagram', 'reddit'] as const;
export type Social = (typeof SOCIALS)[number];
export interface Settings {
  name: string;
  scene: Scene;
  accent: Accent;
  /** The person said "Not now" to the first question. */
  hideStart: boolean;
  photo: boolean;
  engine: Engine;
  city: string;
  use12Hour: boolean;
  showSeconds: boolean;
  showProgress: boolean;
  showProfile: boolean;
  siteIcons: boolean;
  linkView: 'list' | 'grid';
  profile: { role: string; site: string; socials: Partial<Record<Social, string>> };
}
export const DEFAULT_SETTINGS: Settings = {
  name: '',
  scene: 'auto',
  accent: 'scene',
  hideStart: false,
  photo: false,
  engine: 'Google',
  city: '',
  use12Hour: false,
  showSeconds: false,
  showProgress: false,
  showProfile: false,
  siteIcons: false,
  linkView: 'list',
  profile: { role: '', site: '', socials: {} },
};
export interface Focus {
  questId: string;
  endsAt: number;
}
export interface MigrationReport {
  at: number;
  /** false on a fresh install. */
  fromV1: boolean;
  moved: { bookmarks: number; notes: number; tasks: number; favourites: number };
  /** Tasks v1 had stored but showed nowhere. */
  rescued: number;
  /** v1 keys that could not be read. Their raw text is in v1:raw. */
  failed: string[];
  /** Entries with nothing usable in them. */
  skipped: number;
  seen: boolean;
}
export interface Meta {
  schema: 2;
  migration: MigrationReport | null;
  welcomed: boolean;
}

type Raw = Record<string, unknown>;
const isObj = (v: unknown): v is Raw => typeof v === 'object' && v !== null && !Array.isArray(v);
const str = (v: unknown, d = ''): string => (typeof v === 'string' ? v : d);
const num = (v: unknown, d = 0): number => (typeof v === 'number' && Number.isFinite(v) ? v : d);
const numOrNull = (v: unknown): number | null => (typeof v === 'number' ? v : null);
const strOrNull = (v: unknown): string | null => (typeof v === 'string' && v ? v : null);
const strs = (v: unknown): string[] => (Array.isArray(v) ? v.filter((x) => typeof x === 'string') : []);
const oneOf = <T extends string>(v: unknown, all: readonly T[], d: T): T =>
  all.includes(v as T) ? (v as T) : d;

const base = (r: Raw): Raw & Base => ({
  ...r,
  id: r.id as string,
  createdAt: num(r.createdAt),
  updatedAt: num(r.updatedAt),
});

const parsers: { [K in Kind]: (r: Raw) => Records[K] | null } = {
  quest: (r) =>
    typeof r.title !== 'string'
      ? null
      : {
          ...base(r),
          title: r.title,
          status: oneOf(r.status, ['active', 'waiting', 'done'], 'waiting'),
          rank: num(r.rank),
          tabs: (Array.isArray(r.tabs) ? r.tabs : [])
            .filter((t): t is Raw => isObj(t) && typeof t.url === 'string')
            .map((t) => ({ ...t, url: t.url as string, title: str(t.title) })),
          steps: (Array.isArray(r.steps) ? r.steps : [])
            .filter((s): s is Raw => isObj(s) && typeof s.id === 'string')
            .map((s) => ({ ...s, id: s.id as string, text: str(s.text), done: s.done === true })),
          note: str(r.note),
          doneAt: numOrNull(r.doneAt),
          resumes: Array.isArray(r.resumes) ? r.resumes.filter((n) => typeof n === 'number') : [],
        },
  task: (r) =>
    typeof r.title !== 'string'
      ? null
      : {
          ...base(r),
          title: r.title,
          listId: strOrNull(r.listId),
          due: strOrNull(r.due),
          doneAt: numOrNull(r.doneAt),
          reminded: r.reminded === true,
        },
  list: (r) => (typeof r.title === 'string' ? { ...base(r), title: r.title } : null),
  collection: (r) => (typeof r.title === 'string' ? { ...base(r), title: r.title } : null),
  link: (r) =>
    typeof r.url !== 'string'
      ? null
      : {
          ...base(r),
          url: r.url,
          title: str(r.title, r.url),
          tags: strs(r.tags),
          collectionId: strOrNull(r.collectionId),
          pinned: r.pinned === true,
        },
  note: (r) =>
    typeof r.body !== 'string'
      ? null
      : {
          ...base(r),
          title: str(r.title),
          body: r.body,
          tags: strs(r.tags),
          kind: oneOf(r.kind, ['note', 'snippet', 'markdown'], 'note'),
          pinned: r.pinned === true,
        },
  dock: (r) =>
    typeof r.url !== 'string'
      ? null
      : { ...base(r), url: r.url, name: str(r.name, r.url), rank: num(r.rank) },
};

export const parseRecord = <K extends Kind>(kind: K, id: string, value: unknown): Records[K] | null =>
  isObj(value) && value.id === id ? (parsers[kind](value) as Records[K] | null) : null;

export const parseSettings = (v: unknown): Settings => {
  const r = isObj(v) ? v : {};
  const d = DEFAULT_SETTINGS;
  const p = isObj(r.profile) ? r.profile : {};
  const bool = (k: keyof Settings) => (typeof r[k] === 'boolean' ? (r[k] as boolean) : (d[k] as boolean));
  return {
    ...r,
    name: str(r.name),
    scene: oneOf(r.scene, ['auto', 'day', 'dusk', 'night'], d.scene),
    accent: oneOf(r.accent, ACCENTS, d.accent),
    hideStart: bool('hideStart'),
    photo: bool('photo'),
    engine: oneOf(r.engine, ['Google', 'DuckDuckGo', 'Bing'], d.engine),
    city: str(r.city),
    use12Hour: bool('use12Hour'),
    showSeconds: bool('showSeconds'),
    showProgress: bool('showProgress'),
    showProfile: bool('showProfile'),
    siteIcons: bool('siteIcons'),
    linkView: oneOf(r.linkView, ['list', 'grid'], d.linkView),
    profile: {
      role: str(p.role),
      site: str(p.site),
      socials: isObj(p.socials)
        ? Object.fromEntries(Object.entries(p.socials).filter(([, u]) => typeof u === 'string' && u))
        : {},
    },
  };
};

export const parseFocus = (v: unknown): Focus | null =>
  isObj(v) && typeof v.questId === 'string' && typeof v.endsAt === 'number'
    ? { questId: v.questId, endsAt: v.endsAt }
    : null;

export const parseMeta = (v: unknown): Meta => ({
  ...(isObj(v) ? v : {}),
  schema: 2,
  migration: isObj(v) && isObj(v.migration) ? (v.migration as unknown as MigrationReport) : null,
  welcomed: isObj(v) && v.welcomed === true,
});

export const keyOf = (kind: Kind, id: string): string => `${kind}:${id}`;
export const splitKey = (key: string): [Kind, string] | null => {
  const at = key.indexOf(':');
  const kind = key.slice(0, at) as Kind;
  return at > 0 && KINDS.includes(kind) ? [kind, key.slice(at + 1)] : null;
};

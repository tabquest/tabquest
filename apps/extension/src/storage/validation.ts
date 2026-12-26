import { isObject, type UnknownObject } from './guards';
import {
  ACCENTS,
  CORNERS,
  DEFAULT_LOOK,
  DEFAULT_SETTINGS,
  FONTS,
  type Focus,
  GLASS_LEVELS,
  LAYOUTS,
  type Look,
  type Meta,
  type MigrationReport,
  PALETTES,
  type RecordBase,
  type RecordKind,
  type RecordMap,
  SCENES,
  SEARCH_ENGINES,
  type Settings,
  TEXT_SIZES,
  WIDGETS,
} from './records';

/*
 * The check each stored value must pass when read.
 * A record that fails is reported as unreadable and is never overwritten.
 * Unknown fields are kept, so a newer version's data survives an older one.
 */

// Short names keep the parsers below readable as a table: v is the raw value, d the default, r a raw record.
const str = (v: unknown, d = ''): string => (typeof v === 'string' ? v : d);
const num = (v: unknown, d = 0): number => (typeof v === 'number' && Number.isFinite(v) ? v : d);
const numOrNull = (v: unknown): number | null => (typeof v === 'number' ? v : null);
const strOrNull = (v: unknown): string | null => (typeof v === 'string' && v ? v : null);
const strs = (v: unknown): string[] => (Array.isArray(v) ? v.filter((x) => typeof x === 'string') : []);
const oneOf = <T extends string>(v: unknown, all: readonly T[], d: T): T =>
  all.find((known) => known === v) ?? d;

const base = (r: UnknownObject): UnknownObject & RecordBase => ({
  ...r,
  id: r.id as string,
  createdAt: num(r.createdAt),
  updatedAt: num(r.updatedAt),
});

const parsers: { [K in RecordKind]: (r: UnknownObject) => RecordMap[K] | null } = {
  quest: (r) =>
    typeof r.title !== 'string'
      ? null
      : {
          ...base(r),
          title: r.title,
          status: oneOf(r.status, ['active', 'waiting', 'done'], 'waiting'),
          rank: num(r.rank),
          tabs: (Array.isArray(r.tabs) ? r.tabs : [])
            .filter((t): t is UnknownObject => isObject(t) && typeof t.url === 'string')
            .map((t) => ({ ...t, url: t.url as string, title: str(t.title) })),
          steps: (Array.isArray(r.steps) ? r.steps : [])
            .filter((s): s is UnknownObject => isObject(s) && typeof s.id === 'string')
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

export const parseRecord = <K extends RecordKind>(
  kind: K,
  id: string,
  value: unknown,
): RecordMap[K] | null =>
  isObject(value) && value.id === id ? (parsers[kind](value) as RecordMap[K] | null) : null;

const between = (v: unknown, low: number, high: number, d: number) =>
  Math.min(high, Math.max(low, num(v, d)));

const parseLook = (v: unknown): Look => {
  const r = isObject(v) ? v : {};
  const d = DEFAULT_LOOK;
  return {
    ...r,
    palette: oneOf(r.palette, PALETTES, d.palette),
    hue: between(r.hue, 0, 360, d.hue),
    accentHue: between(r.accentHue, 0, 360, d.accentHue),
    glass: oneOf(r.glass, GLASS_LEVELS, d.glass),
    corners: oneOf(r.corners, CORNERS, d.corners),
    mountains: r.mountains !== false,
    photoBlur: between(r.photoBlur, 0, 40, d.photoBlur),
    font: oneOf(r.font, FONTS, d.font),
    headingFont: oneOf(r.headingFont, [...FONTS, 'same'], d.headingFont),
    ownFont: str(r.ownFont),
    textSize: oneOf(r.textSize, TEXT_SIZES, d.textSize),
    layout: oneOf(r.layout, LAYOUTS, d.layout),
    hidden: WIDGETS.filter((widget) => strs(r.hidden).includes(widget)),
  };
};

export const parseSettings = (v: unknown): Settings => {
  const r = isObject(v) ? v : {};
  const d = DEFAULT_SETTINGS;
  const p = isObject(r.profile) ? r.profile : {};
  const bool = (k: keyof Settings) => (typeof r[k] === 'boolean' ? (r[k] as boolean) : (d[k] as boolean));
  return {
    ...r,
    name: str(r.name),
    scene: oneOf(r.scene, SCENES, d.scene),
    accent: oneOf(r.accent, ACCENTS, d.accent),
    look: parseLook(r.look),
    hideStart: bool('hideStart'),
    photo: bool('photo'),
    engine: oneOf(r.engine, SEARCH_ENGINES, d.engine),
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
      socials: isObject(p.socials)
        ? Object.fromEntries(Object.entries(p.socials).filter(([, u]) => typeof u === 'string' && u))
        : {},
    },
  };
};

export const parseFocus = (v: unknown): Focus | null =>
  isObject(v) && typeof v.questId === 'string' && typeof v.endsAt === 'number'
    ? { questId: v.questId, endsAt: v.endsAt }
    : null;

const parseMigrationReport = (v: unknown): MigrationReport | null => {
  if (!isObject(v)) return null;
  const moved = isObject(v.moved) ? v.moved : {};
  return {
    ...v,
    at: num(v.at),
    fromV1: v.fromV1 === true,
    moved: {
      bookmarks: num(moved.bookmarks),
      notes: num(moved.notes),
      tasks: num(moved.tasks),
      favourites: num(moved.favourites),
    },
    rescued: num(v.rescued),
    failed: strs(v.failed),
    skipped: num(v.skipped),
    seen: v.seen === true,
  };
};

export const parseMeta = (v: unknown): Meta => {
  const r = isObject(v) ? v : {};
  return {
    ...r,
    schema: 2,
    migration: parseMigrationReport(r.migration),
    welcomed: r.welcomed === true,
    ...(isObject(r.features)
      ? { features: Object.fromEntries(Object.entries(r.features).map(([name, at]) => [name, num(at)])) }
      : {}),
  };
};

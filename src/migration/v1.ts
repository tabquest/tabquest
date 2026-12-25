import type {
  Accent,
  Collection,
  DockItem,
  Engine,
  Link,
  List,
  MigrationReport,
  Note,
  Settings,
  Social,
  Task,
} from '../storage/schema';
import { DEFAULT_SETTINGS, SOCIALS } from '../storage/schema';

/** Every v1 key that can hold something a person typed or chose. */
export const V1_DATA_KEYS = [
  'settings',
  'bookmarkManager',
  'bookmarks',
  'folders',
  'tasks',
  'taskFolders',
  'notesManager',
  'bookmarkViewMode',
] as const;
/** Proof that v1 ran here, even if nothing was saved. */
export const V1_MARKER_KEYS = ['version_info', 'tabquest_feedback_last_shown', 'tabquest_feedback_submitted'];

export type RawV1 = Partial<Record<string, string>>;
export interface Converted {
  records: {
    collection: Collection[];
    link: Link[];
    list: List[];
    task: Task[];
    note: Note[];
    dock: DockItem[];
  };
  settings: Settings;
  report: Omit<MigrationReport, 'at' | 'seen'>;
}

type Raw = Record<string, unknown>;
const isObj = (v: unknown): v is Raw => typeof v === 'object' && v !== null && !Array.isArray(v);
const text = (v: unknown): string =>
  typeof v === 'string' ? v : typeof v === 'number' ? String(v) : '';

/** The favourites v1 showed to people who never opened Settings. */
/** Colour themes of 1.x that map to a colour here. The rest were the default green. */
const THEME_ACCENT: Record<string, Accent> = {
  aurora_borealis: 'cyan',
  arctic_frost: 'cyan',
  cyber_neon: 'pink',
  velvet_rose: 'rose',
  ember_glow: 'orange',
};

const V1_DEFAULT_DOCK = [
  { url: 'https://www.notion.com', name: 'Notion' },
  { url: 'https://www.eraser.io', name: 'Eraser' },
  { url: 'https://www.netflix.com', name: 'Netflix' },
  { url: 'https://youtube.com', name: 'YouTube' },
  { url: 'https://chatgpt.com', name: 'ChatGPT' },
  { url: 'https://www.primevideo.com/region/eu/storefront', name: 'Prime' },
];
const V1_DEFAULT_SOCIALS = new Set([
  'https://www.linkedin.com/',
  'https://github.com/tabquest',
  'https://www.instagram.com',
]);

/**
 * Pure and repeatable: the same v1 text always gives the same v2 records and ids.
 * One damaged key never stops the others.
 */
export const convertV1 = (raw: RawV1, now: number): Converted => {
  const failed: string[] = [];
  let skipped = 0;

  const read = (key: string): unknown => {
    const value = raw[key];
    if (value === undefined) return undefined;
    try {
      return JSON.parse(value);
    } catch {
      failed.push(key);
      return undefined;
    }
  };
  /** Valid JSON of the wrong shape is a failure too: say so instead of dropping it quietly. */
  const rows = (key: string, value: unknown): Raw[] => {
    if (value === undefined || value === null) return [];
    if (!Array.isArray(value)) {
      if (!failed.includes(key)) failed.push(key);
      return [];
    }
    const good = value.filter(isObj);
    skipped += value.length - good.length;
    return good;
  };
  /** Keeps v1 ids. v1 used the clock for ids, so two items can share one: suffix, never drop. */
  const ids = () => {
    const used = new Set<string>();
    return (row: Raw, index: number): string => {
      const wanted = text(row.id) || `v1-${index}`;
      let id = wanted;
      for (let n = 2; used.has(id); n++) id = `${wanted}-${n}`;
      used.add(id);
      return id;
    };
  };
  const when = (v: unknown): number => {
    const t = typeof v === 'number' ? v : typeof v === 'string' ? Date.parse(v) : NaN;
    return Number.isFinite(t) ? t : now;
  };
  const tagsOf = (v: unknown): string[] =>
    (Array.isArray(v) ? v.map(text) : text(v).split(',')).map((t) => t.trim()).filter(Boolean);

  // Bookmarks. The oldest format used two separate keys; v1 left them behind on upgrade.
  const manager = read('bookmarkManager');
  if (manager !== undefined && !isObj(manager)) failed.push('bookmarkManager');
  const m = isObj(manager) ? manager : {};
  const seenLinks = new Set<string>();
  const seenFolders = new Set<string>();
  const merge = (seen: Set<string>, ...groups: Raw[][]) =>
    groups.flatMap((group) => {
      const older = group.filter((r) => !text(r.id) || !seen.has(text(r.id)));
      group.forEach((r) => seen.add(text(r.id)));
      return older;
    });
  const folders = merge(
    seenFolders,
    rows('bookmarkManager', m.folders),
    rows('folders', read('folders')),
  ).filter((f) => !f.isDefault && f.id !== 'favorites');
  const bookmarks = merge(
    seenLinks,
    rows('bookmarkManager', m.bookmarks),
    rows('bookmarks', read('bookmarks')),
  );

  const collectionId = ids();
  const collection = folders.map((f, i): Collection => ({
    id: collectionId(f, i),
    title: text(f.title) || 'Untitled',
    createdAt: now,
    updatedAt: now,
  }));
  const collectionIds = new Set(collection.map((c) => c.id));
  const linkId = ids();
  const link = bookmarks.flatMap((b, i): Link[] => {
    const url = text(b.url);
    if (!url) {
      skipped++;
      return [];
    }
    const folder = text(b.folder) || text(b.originalFolder);
    return [
      {
        id: linkId(b, i),
        title: text(b.title) || url,
        url,
        tags: tagsOf(b.tags),
        collectionId: collectionIds.has(folder) ? folder : null,
        pinned: b.starred === true,
        createdAt: when(b.dateAdded),
        updatedAt: now,
      },
    ];
  });

  // Tasks
  const listId = ids();
  const list = rows('taskFolders', read('taskFolders'))
    .filter((f) => !f.isDefault && f.id !== 'today' && f.id !== 'archive')
    .map((f, i): List => ({
      id: listId(f, i),
      title: text(f.title) || 'Untitled',
      createdAt: now,
      updatedAt: now,
    }));
  const listIds = new Set(list.map((l) => l.id));
  const today = new Date(now).setHours(0, 0, 0, 0);
  const taskId = ids();
  let rescued = 0;
  const task = rows('tasks', read('tasks')).map((t, i): Task => {
    const folder = text(t.folder);
    const home = [folder, text(t.previousFolder), text(t.originalFolder)].find((f) => listIds.has(f));
    const due = text(t.reminderDateTime) || null;
    const dueAt = due ? Date.parse(due) : NaN;
    const done = t.completed === true;
    // v1's Today showed only tasks dated today; every other list matched on folder alone.
    const shownInV1 = done || listIds.has(folder) || (dueAt >= today && dueAt < today + 864e5);
    if (!shownInV1) rescued++;
    return {
      id: taskId(t, i),
      title: text(t.title) || 'Untitled task',
      listId: home ?? null,
      due,
      doneAt: done ? when(t.completedDate) : null,
      // Old reminders must not all go off on the first v2 tab.
      reminded: t.reminderSent === true || dueAt <= now,
      createdAt: when(t.dateAdded),
      updatedAt: now,
    };
  });

  // Notes
  const noteId = ids();
  const note = rows('notesManager', read('notesManager')).map((n, i): Note => ({
    id: noteId(n, i),
    title: text(n.heading),
    body: text(n.content),
    tags: tagsOf(n.tags),
    kind: n.type === 'snippet' || n.type === 'markdown' ? n.type : 'note',
    pinned: n.starred === true,
    createdAt: when(n.timestamp),
    updatedAt: now,
  }));

  // Settings
  const saved = read('settings');
  if (saved !== undefined && !isObj(saved)) failed.push('settings');
  const s = isObj(saved) ? saved : null;
  const favourites = s && 'bookmarks' in s ? rows('settings', s.bookmarks) : V1_DEFAULT_DOCK;
  const dockId = ids();
  const dock = favourites.flatMap((f: Raw, i): DockItem[] => {
    const url = text(f.url);
    if (!url) {
      skipped++;
      return [];
    }
    const id = dockId({}, i);
    return [{ id, url, name: text(f.name) || url, rank: i, createdAt: now, updatedAt: now }];
  });

  const socials: Partial<Record<Social, string>> = {};
  const savedSocials = isObj(s?.socialProfiles) ? s.socialProfiles : {};
  for (const key of SOCIALS) {
    const url = text(savedSocials[key]).trim();
    if (url && !V1_DEFAULT_SOCIALS.has(url)) socials[key] = url;
  }
  const name = text(s?.userName);
  const role = text(s?.userRole);
  const profile = {
    role: role === 'developer' ? '' : role,
    site: text(s?.userPortfolioUrl),
    socials,
  };
  const engine = text(s?.searchEngine) as Engine;
  const settings: Settings = {
    ...DEFAULT_SETTINGS,
    // All v1 themes were near-black. Keep people in the dark until they choose.
    scene: 'night',
    accent: THEME_ACCENT[text(s?.theme)] ?? 'scene',
    name: name === 'user_name' ? '' : name,
    engine: ['Google', 'DuckDuckGo', 'Bing'].includes(engine) ? engine : 'Google',
    city: text(s?.weatherLocation),
    use12Hour: s?.use12Hour === true,
    showSeconds: s ? s.hideSeconds !== true : true,
    showProgress: true,
    showProfile: !!(profile.role || profile.site || Object.keys(socials).length),
    siteIcons: true,
    linkView: raw.bookmarkViewMode === 'grid' ? 'grid' : 'list',
    profile,
  };

  return {
    records: { collection, link, list, task, note, dock },
    settings,
    report: {
      fromV1: true,
      moved: { bookmarks: link.length, notes: note.length, tasks: task.length, favourites: dock.length },
      rescued,
      failed: [...new Set(failed)],
      skipped,
    },
  };
};

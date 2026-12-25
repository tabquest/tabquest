/** The shape of everything TabQuest stores. `validation.ts` checks it on every read. */
export interface RecordBase {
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
export interface Quest extends RecordBase {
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
export interface Task extends RecordBase {
  title: string;
  /** null is the Inbox. */
  listId: string | null;
  /** Local time: YYYY-MM-DD or YYYY-MM-DDTHH:mm. */
  due: string | null;
  doneAt: number | null;
  reminded: boolean;
}
export interface List extends RecordBase {
  title: string;
}
export interface Collection extends RecordBase {
  title: string;
}
export interface Link extends RecordBase {
  title: string;
  url: string;
  tags: string[];
  collectionId: string | null;
  pinned: boolean;
}
export type NoteKind = 'note' | 'snippet' | 'markdown';
export interface Note extends RecordBase {
  title: string;
  body: string;
  tags: string[];
  kind: NoteKind;
  pinned: boolean;
}
export interface DockItem extends RecordBase {
  name: string;
  url: string;
  rank: number;
}
export interface RecordMap {
  quest: Quest;
  task: Task;
  list: List;
  collection: Collection;
  link: Link;
  note: Note;
  dock: DockItem;
}
export type RecordKind = keyof RecordMap;
export const RECORD_KINDS: RecordKind[] = ['quest', 'task', 'list', 'collection', 'link', 'note', 'dock'];

export const SCENES = ['auto', 'day', 'dusk', 'night'] as const;
export type Scene = (typeof SCENES)[number];
/** `scene` uses the scene's own colour. */
export const ACCENTS = ['scene', 'cyan', 'pink', 'rose', 'orange'] as const;
export type Accent = (typeof ACCENTS)[number];
export const SEARCH_ENGINES = ['Google', 'DuckDuckGo', 'Bing'] as const;
export type SearchEngine = (typeof SEARCH_ENGINES)[number];
export const SOCIAL_NETWORKS = ['linkedin', 'github', 'twitter', 'instagram', 'reddit'] as const;
export type SocialNetwork = (typeof SOCIAL_NETWORKS)[number];
export interface Settings {
  name: string;
  scene: Scene;
  accent: Accent;
  /** The person said "Not now" to the first question. */
  hideStart: boolean;
  photo: boolean;
  engine: SearchEngine;
  city: string;
  use12Hour: boolean;
  showSeconds: boolean;
  showProgress: boolean;
  showProfile: boolean;
  siteIcons: boolean;
  linkView: 'list' | 'grid';
  profile: { role: string; site: string; socials: Partial<Record<SocialNetwork, string>> };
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
  showProgress: true,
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
  /** Tasks v1 had stored but showed nowhere. Always 0 from 1.6.1, which showed them all. */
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
  /** Has been through the welcome, or skipped it. */
  welcomed: boolean;
  /** When each new feature was first shown. See `domain/newFeatures.ts`. */
  features?: Record<string, number>;
}

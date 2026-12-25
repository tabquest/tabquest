import type {
  Collection,
  DockItem,
  Link,
  List,
  MigrationReport,
  Note,
  Settings,
  Task,
} from '@/storage/records';
import { convertBookmarks } from './convertBookmarks';
import { convertNotes } from './convertNotes';
import { convertSettings } from './convertSettings';
import { convertTasks } from './convertTasks';
import { type RawV1, V1Reader } from './v1Reader';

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
export const V1_MARKER_KEYS = [
  'version_info',
  'tabquest_feedback_last_shown',
  'tabquest_feedback_submitted',
] as const;

export interface ConvertedV1 {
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

/** Pure and repeatable: the same v1 text always gives the same v2 records and ids. */
export const convertV1 = (raw: RawV1, now: number): ConvertedV1 => {
  const reader = new V1Reader(raw, now);
  const { collection, link } = convertBookmarks(reader);
  const { list, task, rescued } = convertTasks(reader);
  const note = convertNotes(reader);
  const { settings, dock } = convertSettings(reader, raw.bookmarkViewMode);
  return {
    records: { collection, link, list, task, note, dock },
    settings,
    report: {
      fromV1: true,
      moved: { bookmarks: link.length, notes: note.length, tasks: task.length, favourites: dock.length },
      rescued,
      failed: reader.failed,
      skipped: reader.skipped,
    },
  };
};

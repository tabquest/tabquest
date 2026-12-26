import { bringToFront } from '@/actions/questActions';
import { resumeQuest } from '@/actions/tabActions';
import { findQuests, makeCurrent, nextStep } from '@/domain/quests';
import { openTasks } from '@/domain/tasks';
import { matchesAllWords } from '@/domain/textSearch';
import type { LibraryTab } from '@/features/library/LibraryDialog';
import { isWebUrl } from '@/platform/url';
import type { AppState } from '@/storage/database';
import type { Link, Note, Quest, Task } from '@/storage/records';
import { attempt } from '@/ui/toastStore';
import { describeWebSearch, openOrSearch, searchYouTube } from './webSearch';

export interface SearchResult {
  key: string;
  kind: 'Quest' | 'Bookmark' | 'Note' | 'Task' | 'Web';
  title: string;
  detail: string;
  open: () => void;
}

export type OpenLibrary = (tab: LibraryTab, focusId: string) => void;

const MAX_QUESTS = 3;
const MAX_BOOKMARKS = 4;
const MAX_NOTES = 3;
const MAX_TASKS = 3;

const questResult = (quest: Quest): SearchResult => ({
  key: quest.id,
  kind: 'Quest',
  title: quest.title,
  detail: nextStep(quest)?.text ?? (quest.status === 'done' ? 'Finished' : 'No next step yet'),
  open: () => void (quest.tabs.length ? attempt(resumeQuest(quest)) : bringToFront(makeCurrent(quest.id))),
});

const bookmarkResult = (link: Link, openLibrary: OpenLibrary): SearchResult => ({
  key: link.id,
  kind: 'Bookmark',
  title: link.title,
  detail: link.url,
  open: () => (isWebUrl(link.url) ? location.assign(link.url) : openLibrary('bookmarks', link.id)),
});

const noteResult = (note: Note, openLibrary: OpenLibrary): SearchResult => ({
  key: note.id,
  kind: 'Note',
  title: note.title || note.body.slice(0, 60),
  detail: note.tags.join(', '),
  open: () => openLibrary('notes', note.id),
});

const taskResult = (task: Task, listName: string, openLibrary: OpenLibrary): SearchResult => ({
  key: task.id,
  kind: 'Task',
  title: task.title,
  detail: listName,
  open: () => openLibrary('lists', task.listId ?? ''),
});

const findSaved = (state: AppState, query: string, openLibrary: OpenLibrary): SearchResult[] => {
  const links = Object.values(state.link).filter((link) =>
    matchesAllWords(query, [link.title, link.url, ...link.tags]),
  );
  const notes = Object.values(state.note).filter((note) =>
    matchesAllWords(query, [note.title, note.body, ...note.tags]),
  );
  const tasks = openTasks(state).filter((task) => matchesAllWords(query, [task.title]));
  const listName = (task: Task) => (task.listId && state.list[task.listId]?.title) || 'Inbox';
  return [
    ...findQuests(state, query).slice(0, MAX_QUESTS).map(questResult),
    ...links.slice(0, MAX_BOOKMARKS).map((link) => bookmarkResult(link, openLibrary)),
    ...notes.slice(0, MAX_NOTES).map((note) => noteResult(note, openLibrary)),
    ...tasks.slice(0, MAX_TASKS).map((task) => taskResult(task, listName(task), openLibrary)),
  ];
};

/** Everything saved that matches, then the web. Empty when nothing is typed. */
export const findResults = (state: AppState, query: string, openLibrary: OpenLibrary): SearchResult[] => {
  if (!query) return [];
  const { engine } = state.settings;
  return [
    ...findSaved(state, query, openLibrary),
    {
      key: 'web',
      kind: 'Web',
      title: describeWebSearch(query, engine),
      detail: 'Enter',
      open: () => void attempt(openOrSearch(query, engine)),
    },
    {
      key: 'youtube',
      kind: 'Web',
      title: `Search YouTube for “${query}”`,
      detail: '',
      open: () => searchYouTube(query),
    },
  ];
};

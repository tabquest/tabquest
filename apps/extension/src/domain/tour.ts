import type { Change, Decide } from '@/storage/database';
import type { Meta } from '@/storage/records';

/** What has to be open for a stop to be seen. The part after the colon is the tab. */
export type TourPlace =
  | 'library:bookmarks'
  | 'library:notes'
  | 'library:lists'
  | 'customise:theme'
  | 'customise:style'
  | 'customise:page'
  | 'settings:data';

export interface TourStop {
  /** Never reuse one: it is stored, to remember what someone has already seen. */
  id: string;
  chapter: (typeof CHAPTERS)[number];
  title: string;
  text: string;
  /** The `data-tour` attribute of what to light up. Without it the text stands in the middle. */
  target?: string;
  opens?: TourPlace;
  /** Marks it "New" for a week for people who had TabQuest before it, and puts it in "What's new". */
  isNew?: boolean;
}

export const CHAPTERS = ['Quests', 'Your day', 'Finding things', 'Make it yours'] as const;

/**
 * The whole tour, in order. This list is all there is to change when a feature ships:
 *
 * 1. Add a stop with `isNew: true`.
 * 2. Put `data-tour="<target>"` on the thing it points at.
 *
 * It then joins the tour, "What's new" and the week of "New" marks. Take `isNew` off a release or two later.
 * A stop whose target is not on the page (a hidden card, no quest yet) is left out.
 */
export const TOUR = [
  {
    id: 'quest',
    chapter: 'Quests',
    target: 'quest',
    title: 'Your quest',
    text: 'A quest is something you want to finish. The card shows its next step.',
  },
  {
    id: 'climb',
    chapter: 'Quests',
    target: 'climb',
    title: 'The climb',
    text: 'Each point is a step. Click it when it is done. The flag at the top finishes the quest.',
    isNew: true,
  },
  {
    id: 'steps',
    chapter: 'Quests',
    target: 'steps',
    title: 'All steps',
    text: 'Opens the full list, where you can add steps and tick them in any order.',
  },
  {
    id: 'save',
    chapter: 'Quests',
    target: 'save',
    title: 'Save tabs',
    text: 'Puts the tabs of this window in a quest and closes them. Resume, on the card, opens them again.',
  },
  {
    id: 'timer',
    chapter: 'Quests',
    target: 'timer',
    title: 'Focus timer',
    text: 'Counts down 25 minutes. It keeps running when you open other tabs.',
  },
  {
    id: 'quests',
    chapter: 'Quests',
    target: 'quests',
    title: 'More quests',
    text: 'Up to three stay open. Click one to bring it to the card. A fourth moves the oldest to waiting.',
  },
  {
    id: 'progress',
    chapter: 'Your day',
    target: 'progress',
    title: 'Day and year in progress',
    text: 'How much of today and of this year is gone.',
  },
  {
    id: 'week',
    chapter: 'Your day',
    target: 'week',
    title: 'Your week',
    text: 'Click a day to see or add its tasks. A dot means something is due.',
    isNew: true,
  },
  {
    id: 'tasks',
    chapter: 'Your day',
    target: 'task',
    title: 'Tasks and reminders',
    text: 'Type “Pay rent friday 9am” and you get a reminder then. Press Q to jump here.',
  },
  {
    id: 'search',
    chapter: 'Finding things',
    target: 'search',
    title: 'Search',
    text: 'Finds your quests, bookmarks, notes and tasks, and searches the web. Press / to jump here.',
  },
  {
    id: 'favourites',
    chapter: 'Finding things',
    target: 'favourites',
    title: 'Favourite sites',
    text: 'Drag icons to reorder them. Use the pencil to add, edit or remove sites.',
  },
  {
    id: 'library',
    chapter: 'Finding things',
    target: 'library',
    opens: 'library:bookmarks',
    title: 'Library: bookmarks',
    text: 'Bookmarks with collections, tags and search.',
    isNew: true,
  },
  {
    id: 'notes',
    chapter: 'Finding things',
    target: 'library',
    opens: 'library:notes',
    title: 'Library: notes',
    text: 'Plain text, Markdown or code.',
  },
  {
    id: 'lists',
    chapter: 'Finding things',
    target: 'library',
    opens: 'library:lists',
    title: 'Library: lists',
    text: 'Every task, sorted into your own lists.',
  },
  {
    id: 'shortcuts',
    chapter: 'Finding things',
    title: 'From any website',
    text: 'The TabQuest button in the toolbar and the right-click menu save the page you are on. In the address bar, type tq and a space to find a quest.',
  },
  {
    id: 'theme',
    chapter: 'Make it yours',
    target: 'customise',
    opens: 'customise:theme',
    title: 'Theme and background',
    text: 'Pick a theme or mix your own colour. The page changes as you choose. Your own photo works too.',
    isNew: true,
  },
  {
    id: 'fonts',
    chapter: 'Make it yours',
    target: 'customise',
    opens: 'customise:style',
    title: 'Fonts and glass',
    text: 'Change the font, its size, the corners and how see-through the cards are.',
    isNew: true,
  },
  {
    id: 'layout',
    chapter: 'Make it yours',
    target: 'customise',
    opens: 'customise:page',
    title: 'Layout',
    text: 'Move the cards, or hide the ones you do not use.',
    isNew: true,
  },
  {
    id: 'backup',
    chapter: 'Make it yours',
    target: 'settings',
    opens: 'settings:data',
    title: 'Your data',
    text: 'Everything is stored in this browser only. Download a backup here, or import your browser bookmarks.',
  },
] as const satisfies readonly TourStop[];

export type StopId = (typeof TOUR)[number]['id'];
export type Feature = Extract<(typeof TOUR)[number], { isNew: true }>['id'];

const STOPS: readonly TourStop[] = TOUR;
export const NEW_FEATURES: string[] = STOPS.filter((stop) => stop.isNew).map((stop) => stop.id);

const NEW_FOR_MS = 7 * 24 * 60 * 60 * 1000;
/** Stored instead of a time when there is nothing to point out. */
const NOT_NEW = 0;

/** On a new install everything is new, so nothing is marked. */
const isNewInstall = ({ features, migration }: Meta) => features === undefined && !migration?.fromV1;

/** Starts the week for every new feature this person has not met yet. */
export const noteNewFeatures =
  (now = Date.now()): Decide =>
  ({ meta }): Change | null => {
    const unknown = NEW_FEATURES.filter((id) => meta.features?.[id] === undefined);
    if (!unknown.length) return null;
    const firstShown = isNewInstall(meta) ? NOT_NEW : now;
    const added = Object.fromEntries(unknown.map((id) => [id, firstShown]));
    return { meta: { ...meta, features: { ...meta.features, ...added } } };
  };

export const isNewFeature = ({ features }: Meta, id: string, now = Date.now()): boolean =>
  now - (features?.[id] ?? NOT_NEW) < NEW_FOR_MS;

/** They used it or were shown it, so it is not news any more. */
export const markFeaturesSeen =
  (ids: readonly string[]): Decide =>
  ({ meta }) => {
    const fresh = ids.filter((id) => isNewFeature(meta, id));
    if (!fresh.length) return null;
    const seen = Object.fromEntries(fresh.map((id) => [id, NOT_NEW]));
    return { meta: { ...meta, features: { ...meta.features, ...seen } } };
  };

/** What "What's new" shows: the stops still marked as new. */
export const newStops = (meta: Meta, now = Date.now()): TourStop[] =>
  STOPS.filter((stop) => stop.isNew && isNewFeature(meta, stop.id, now));

export const chapterStops = (chapter: TourStop['chapter']): TourStop[] =>
  STOPS.filter((stop) => stop.chapter === chapter);

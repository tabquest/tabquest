import type { AppState, Change, Decide } from '@/storage/database';
import { newId, newRecordBase } from '@/storage/identity';
import type { Quest, SavedTab, Step } from '@/storage/records';
import { matchesAllWords } from './textSearch';

/** Finishing is the point. A fourth quest sends the oldest active one to the waiting list. */
export const MAX_ACTIVE_QUESTS = 3;
export const FOCUS_MINUTES = 25;
/** How many resume times to remember per quest. */
const MAX_RESUMES = 50;

const byRank = (a: Quest, b: Quest) => a.rank - b.rank;
const questsWith = (state: AppState, status: Quest['status']) =>
  Object.values(state.quest).filter((quest) => quest.status === status);

export const activeQuests = (state: AppState): Quest[] => questsWith(state, 'active').sort(byRank);
export const waitingQuests = (state: AppState): Quest[] => questsWith(state, 'waiting').sort(byRank);
export const finishedQuests = (state: AppState): Quest[] =>
  questsWith(state, 'done').sort((a, b) => (b.doneAt ?? 0) - (a.doneAt ?? 0));

export const currentQuest = (state: AppState): Quest | undefined => activeQuests(state)[0];
export const nextStep = (quest: Quest): Step | undefined => quest.steps.find((step) => !step.done);

export const newStep = (text = ''): Step => ({ id: newId(), text: text.trim(), done: false });

/** Same page twice is one tab. The first copy wins, so nothing already saved is replaced. */
export const mergeTabs = (saved: SavedTab[], added: SavedTab[]): SavedTab[] => {
  const seen = new Set<string>();
  return [...saved, ...added].filter((tab) => {
    if (seen.has(tab.url)) return false;
    seen.add(tab.url);
    return true;
  });
};

/** Puts `quest` in front and keeps at most MAX_ACTIVE_QUESTS active. */
const moveToFront = (state: AppState, quest: Quest): Change => {
  const others = activeQuests(state).filter((other) => other.id !== quest.id);
  const front: Quest = { ...quest, status: 'active', doneAt: null, rank: (others[0]?.rank ?? 0) - 1 };
  const displaced = others
    .slice(MAX_ACTIVE_QUESTS - 1)
    .map((other): Quest => ({ ...other, status: 'waiting' }));
  return { put: { quest: [front, ...displaced] } };
};

/** The quest a change pushed out of the active ones, to tell the person about. */
export const displacedQuest = (change: Change | null): Quest | undefined =>
  change?.put?.quest?.find((quest) => quest.status === 'waiting');

export interface NewQuest {
  title: string;
  step?: string;
  tabs?: SavedTab[];
}

export const createQuest =
  ({ title, step, tabs = [] }: NewQuest) =>
  (state: AppState): Change =>
    moveToFront(state, {
      ...newRecordBase(),
      title: title.trim() || 'Untitled quest',
      status: 'active',
      rank: 0,
      tabs: mergeTabs([], tabs),
      // No made-up step: the page asks for one instead.
      steps: step?.trim() ? [newStep(step)] : [],
      note: '',
      doneAt: null,
      resumes: [],
    });

/** Every edit goes through here so it always starts from the stored copy. */
export const editQuest =
  (id: string, edit: (quest: Quest) => Partial<Quest>): Decide =>
  (state) => {
    const quest = state.quest[id];
    return quest ? { put: { quest: [{ ...quest, ...edit(quest) }] } } : null;
  };

const editAndMoveToFront =
  (id: string, edit: (quest: Quest) => Partial<Quest>): Decide =>
  (state) => {
    const quest = state.quest[id];
    return quest ? moveToFront(state, { ...quest, ...edit(quest) }) : null;
  };

export const makeCurrent = (id: string): Decide => editAndMoveToFront(id, () => ({}));

export const putAside = (id: string): Decide => editQuest(id, () => ({ status: 'waiting' }));

export const addTabs = (id: string, tabs: SavedTab[], step = ''): Decide =>
  editAndMoveToFront(id, (quest) => ({
    tabs: mergeTabs(quest.tabs, tabs),
    steps: step.trim() ? [newStep(step), ...quest.steps] : quest.steps,
  }));

export const removeTab = (id: string, url: string): Decide =>
  editQuest(id, (quest) => ({ tabs: quest.tabs.filter((tab) => tab.url !== url) }));

/** Resuming is the habit we care about, so keep when it happened. Local only. */
export const markResumed = (id: string): Decide =>
  editAndMoveToFront(id, (quest) => ({ resumes: [...quest.resumes, Date.now()].slice(-MAX_RESUMES) }));

export const addStep = (id: string, text: string): Decide =>
  editQuest(id, (quest) => (text.trim() ? { steps: [...quest.steps, newStep(text)] } : {}));

/** Only the flag finishes a quest. After the last step the page asks for another one. */
export const toggleStep = (id: string, stepId: string): Decide =>
  editQuest(id, (quest) => ({
    steps: quest.steps.map((step) => (step.id === stepId ? { ...step, done: !step.done } : step)),
  }));

/** An edited step list, plus what other tabs did to the stored one since the editor opened. */
export const mergeSteps = (opened: Step[], edited: Step[], stored: Step[]): Step[] => {
  const openedIds = new Set(opened.map((step) => step.id));
  const storedById = new Map(stored.map((step) => [step.id, step]));
  const kept = edited
    .map((step) => ({ ...step, text: step.text.trim(), done: storedById.get(step.id)?.done ?? step.done }))
    .filter((step) => step.text && (storedById.has(step.id) || !openedIds.has(step.id)));
  const addedElsewhere = stored.filter((step) => !openedIds.has(step.id));
  return [...kept, ...addedElsewhere];
};

export const finishQuest =
  (id: string): Decide =>
  (state) => {
    const change = editQuest(id, () => ({ status: 'done', doneAt: Date.now() }))(state);
    return change && state.focus?.questId === id ? { ...change, focus: null } : change;
  };

/** Undo for finishing. Anything saved to the quest since then stays. */
export const reopenQuest = (id: string, status: Quest['status']): Decide =>
  editQuest(id, (quest) => (quest.status === 'done' ? { status, doneAt: null } : {}));

export const startFocus =
  (questId: string, minutes = FOCUS_MINUTES) =>
  (): Change => ({ focus: { questId, endsAt: Date.now() + minutes * 60_000 } });

export const stopFocus = () => (): Change => ({ focus: null });

/** Best quest for typed text: active ones first, then waiting, then finished. */
export const findQuests = (state: AppState, query: string): Quest[] =>
  [...activeQuests(state), ...waitingQuests(state), ...finishedQuests(state)].filter((quest) =>
    matchesAllWords(query, [
      quest.title,
      quest.note,
      ...quest.steps.map((step) => step.text),
      ...quest.tabs.map((tab) => tab.title),
    ]),
  );

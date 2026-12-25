import type { Change, State } from '../../storage/db';
import { newId, stamp } from '../../storage/db';
import type { Quest, SavedTab, Step } from '../../storage/schema';

/** Finishing is the point. A fourth quest sends the oldest active one to the waiting list. */
export const MAX_ACTIVE = 3;
export const FOCUS_MINUTES = 25;

const byRank = (a: Quest, b: Quest) => a.rank - b.rank;
const all = (s: State) => Object.values(s.quest);
export const activeQuests = (s: State): Quest[] => all(s).filter((q) => q.status === 'active').sort(byRank);
export const waitingQuests = (s: State): Quest[] => all(s).filter((q) => q.status === 'waiting').sort(byRank);
export const finishedQuests = (s: State): Quest[] =>
  all(s).filter((q) => q.status === 'done').sort((a, b) => (b.doneAt ?? 0) - (a.doneAt ?? 0));
export const nextStep = (q: Quest): Step | undefined => q.steps.find((x) => !x.done);

/** Monday, 00:00 local time. */
export const weekStart = (now = new Date()): number => {
  const d = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  d.setDate(d.getDate() - ((d.getDay() + 6) % 7));
  return d.getTime();
};

const newStep = (text: string): Step => ({ id: newId(), text: text.trim(), done: false });

/** Same page twice is one tab. The first copy wins, so nothing already saved is replaced. */
export const mergeTabs = (saved: SavedTab[], added: SavedTab[]): SavedTab[] => {
  const seen = new Set<string>();
  return [...saved, ...added].filter((t) => !seen.has(t.url) && seen.add(t.url));
};

/** Puts `quest` in front and keeps at most MAX_ACTIVE active. */
const toFront = (s: State, quest: Quest): Quest[] => {
  const others = activeQuests(s).filter((q) => q.id !== quest.id);
  const front: Quest = { ...quest, status: 'active', doneAt: null, rank: (others[0]?.rank ?? 0) - 1 };
  const pushed = others.slice(MAX_ACTIVE - 1).map((q): Quest => ({ ...q, status: 'waiting' }));
  return [front, ...pushed];
};

/** The quest a change pushed out of the active three, to tell the person about. */
export const sentToWaiting = (change: Change | null): Quest | undefined => change?.put?.quest?.find((q) => q.status === 'waiting');

export const createQuest =
  (input: { title: string; step?: string; tabs?: SavedTab[] }) =>
  (s: State): Change => ({
    put: {
      quest: toFront(s, {
        ...stamp(),
        title: input.title.trim() || 'Untitled quest',
        status: 'active',
        rank: 0,
        tabs: mergeTabs([], input.tabs ?? []),
        // No made-up step: the page asks for one instead.
        steps: input.step?.trim() ? [newStep(input.step)] : [],
        note: '',
        doneAt: null,
        resumes: [],
      }),
    },
  });

/** Every edit goes through here so it always starts from the stored copy. */
export const editQuest =
  (id: string, edit: (q: Quest) => Partial<Quest>) =>
  (s: State): Change | null => {
    const q = s.quest[id];
    return q ? { put: { quest: [{ ...q, ...edit(q) }] } } : null;
  };

export const makeCurrent = (id: string) => (s: State): Change | null =>
  s.quest[id] ? { put: { quest: toFront(s, s.quest[id]) } } : null;

export const putAside = (id: string) => editQuest(id, () => ({ status: 'waiting' }));

export const parkInto =
  (id: string, tabs: SavedTab[], step?: string) =>
  (s: State): Change | null => {
    const q = s.quest[id];
    if (!q) return null;
    const steps = step?.trim() ? [newStep(step), ...q.steps] : q.steps;
    return { put: { quest: toFront(s, { ...q, tabs: mergeTabs(q.tabs, tabs), steps }) } };
  };

export const addStep = (id: string, text: string) =>
  editQuest(id, (q) => (text.trim() ? { steps: [...q.steps, newStep(text)] } : {}));

/** An edited step list, plus what other tabs did to the stored one since the editor opened. */
export const mergeSteps = (opened: Step[], edited: Step[], stored: Step[]): Step[] => {
  const before = new Map(opened.map((x) => [x.id, x]));
  const now = new Map(stored.map((x) => [x.id, x]));
  return [
    ...edited
      .map((x) => ({ ...x, text: x.text.trim(), done: now.get(x.id)?.done ?? x.done }))
      .filter((x) => x.text && (now.has(x.id) || !before.has(x.id))),
    ...stored.filter((x) => !before.has(x.id)),
  ];
};

export const removeStep = (id: string, stepId: string) =>
  editQuest(id, (q) => ({ steps: q.steps.filter((x) => x.id !== stepId) }));

export const finishQuest = (id: string) => (s: State): Change | null => {
  const change = editQuest(id, () => ({ status: 'done', doneAt: Date.now() }))(s);
  return change && s.focus?.questId === id ? { ...change, focus: null } : change;
};

/** Only the flag finishes a quest. After the last step the page asks for another one. */
export const toggleStep = (id: string, stepId: string) =>
  editQuest(id, (q) => ({ steps: q.steps.map((x) => (x.id === stepId ? { ...x, done: !x.done } : x)) }));

export const removeTab = (id: string, url: string) =>
  editQuest(id, (q) => ({ tabs: q.tabs.filter((t) => t.url !== url) }));

/** Resuming is the habit we care about, so keep when it happened. Local only. */
export const markResumed = (id: string) => (s: State): Change | null => {
  const q = s.quest[id];
  return q ? { put: { quest: toFront(s, { ...q, resumes: [...q.resumes, Date.now()].slice(-50) }) } } : null;
};

export const startFocus = (questId: string, minutes = FOCUS_MINUTES) => (): Change => ({
  focus: { questId, endsAt: Date.now() + minutes * 60_000 },
});
export const stopFocus = () => (): Change => ({ focus: null });

/** Best quest for typed text: current ones first, then waiting, then finished. */
export const findQuests = (s: State, text: string): Quest[] => {
  const words = text.toLowerCase().split(/\s+/).filter(Boolean);
  return [...activeQuests(s), ...waitingQuests(s), ...finishedQuests(s)].filter((q) => {
    const hay = [q.title, q.note, ...q.steps.map((x) => x.text), ...q.tabs.map((t) => t.title)]
      .join('\n')
      .toLowerCase();
    return words.every((w) => hay.includes(w));
  });
};

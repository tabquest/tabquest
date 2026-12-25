import { resumeQuest } from '@/actions/tabActions';
import { findQuests, nextStep } from '@/domain/quests';
import type { Quest } from '@/storage/records';
import { db } from '@/storage/store';
import type { ExtensionApi } from './api';

const MAX_SUGGESTIONS = 6;
/** Marks text that came from a suggestion instead of the keyboard. */
const ID_PREFIX = '#';

/** What the browser asks for, such as Alt+Enter for a new tab. */
const NEW_TAB: Record<string, 'front' | 'behind' | undefined> = {
  newForegroundTab: 'front',
  newBackgroundTab: 'behind',
};

/** Chrome and Edge read descriptions as XML. Firefox shows them as they are. */
const escapeText = (text: string): string =>
  __BROWSER__ === 'firefox' ? text : text.replace(/[<>&'"]/g, (character) => `&#${character.charCodeAt(0)};`);

const describe = (quest: Quest): string => {
  const fallback = quest.status === 'done' ? 'finished' : 'no next step yet';
  return escapeText(`${quest.title}: ${nextStep(quest)?.text ?? fallback} (${quest.tabs.length} tabs)`);
};

/** Type "tq" and a space in the address bar to find a quest and resume it. */
export const startAddressBar = (api: ExtensionApi, ready: Promise<unknown>): void => {
  api.omnibox.setDefaultSuggestion({ description: 'Resume a TabQuest quest' });

  api.omnibox.onInputChanged.addListener(async (text, suggest) => {
    await ready;
    const quests = findQuests(db.getState(), text).slice(0, MAX_SUGGESTIONS);
    suggest(quests.map((quest) => ({ content: ID_PREFIX + quest.id, description: describe(quest) })));
  });

  api.omnibox.onInputEntered.addListener(async (text, disposition) => {
    await ready;
    const state = db.getState();
    const quest = text.startsWith(ID_PREFIX)
      ? state.quest[text.slice(ID_PREFIX.length)]
      : findQuests(state, text)[0];
    const newTab = NEW_TAB[disposition];
    const url = api.runtime.getURL('index.html');
    if (quest?.tabs.length) await resumeQuest(quest, newTab);
    else if (newTab) await api.tabs.create({ url, active: newTab === 'front' });
    else await api.tabs.update({ url });
  });
};

import { addTabs, createQuest, markResumed } from '@/domain/quests';
import { ext } from '@/platform/browser';
import { isWebUrl } from '@/platform/url';
import type { Change } from '@/storage/database';
import type { Quest, SavedTab } from '@/storage/records';
import { db } from '@/storage/store';

export interface OpenTab extends SavedTab {
  id: number;
}

const toOpenTabs = (tabs: chrome.tabs.Tab[] = []): OpenTab[] =>
  tabs.flatMap(({ id, url, title }) =>
    id !== undefined && isWebUrl(url) ? [{ id, url, title: title || url }] : [],
  );

/** Works from the toolbar popup without any permission prompt. */
export const getActiveTab = async (): Promise<OpenTab | null> =>
  toOpenTabs(await ext?.tabs.query({ active: true, currentWindow: true }))[0] ?? null;

/** Needs the optional `tabs` permission. Pinned tabs are left alone. */
export const getWindowTabs = async (): Promise<OpenTab[]> =>
  toOpenTabs(await ext?.tabs.query({ currentWindow: true, pinned: false }));

export const canSeeAllTabs = async (): Promise<boolean> =>
  (await ext?.permissions.contains({ permissions: ['tabs'] })) ?? false;

/**
 * A tab may have moved on while the form was open. Save where it is now, and close only what is saved.
 */
const readLatest = async (tabs: OpenTab[]): Promise<{ saved: SavedTab[]; closable: Set<number> }> => {
  const windowTabs = (await ext?.tabs.query({ currentWindow: true })) ?? [];
  const liveById = new Map(windowTabs.map((tab) => [tab.id, tab]));
  const closable = new Set<number>();
  const saved = tabs.map((tab): SavedTab => {
    const live = liveById.get(tab.id);
    const url = live?.pendingUrl || live?.url || tab.url;
    if (live && isWebUrl(url)) closable.add(tab.id);
    const hasMoved = url !== tab.url && isWebUrl(url);
    return hasMoved ? { url, title: live?.title || url } : { url: tab.url, title: tab.title };
  });
  return { saved, closable };
};

const closeTabs = async (ids: Set<number>): Promise<void> => {
  if (!ext || !ids.size) return;
  const open = await ext.tabs.query({ currentWindow: true });
  // Closing every tab would close the browser window.
  if (open.every((tab) => tab.id !== undefined && ids.has(tab.id))) await ext.tabs.create({});
  await ext.tabs.remove([...ids]);
};

export interface SaveTabsRequest {
  /** null starts a new quest. */
  questId: string | null;
  title: string;
  step: string;
  tabs: OpenTab[];
}

/** Saves first. Tabs are closed only after the save has succeeded. */
export const saveAndCloseTabs = async ({ questId, title, step, tabs }: SaveTabsRequest): Promise<Change> => {
  const { saved, closable } = await readLatest(tabs);
  const change = await db.update(
    questId ? addTabs(questId, saved, step) : createQuest({ title, step, tabs: saved }),
  );
  if (!change) throw new Error('That quest no longer exists.');
  await closeTabs(closable);
  return change;
};

/**
 * Opens the first tab in place of the current page and the rest behind it.
 * If the current page is itself in the quest, it stays and the rest open behind it.
 * With the `tabs` permission, pages already open in this window are not opened again.
 * `newTab` leaves the current page alone: the first tab opens in front of it or behind it.
 */
export const resumeQuest = async (quest: Quest, newTab?: 'front' | 'behind'): Promise<void> => {
  const urls = quest.tabs.map((tab) => tab.url).filter(isWebUrl);
  const here = await getActiveTab();
  const isHereSaved = here !== null && urls.includes(here.url);
  const openTabs = (await canSeeAllTabs()) ? await getWindowTabs() : [];
  const openIdByUrl = new Map([...openTabs, ...(here ? [here] : [])].map((tab) => [tab.url, tab.id]));
  const missing = urls.filter((url) => !openIdByUrl.has(url));
  const [first, ...others] = missing;
  await db.update(markResumed(quest.id));

  if (!first) {
    if (isHereSaved || newTab === 'behind') return;
    const alreadyOpen = openIdByUrl.get(urls[0] ?? '');
    if (alreadyOpen !== undefined) await ext?.tabs.update(alreadyOpen, { active: true });
    return;
  }
  if (!ext) {
    window.open(first, '_blank');
    return;
  }
  if (newTab) await ext.tabs.create({ url: first, active: newTab === 'front' });
  for (const url of isHereSaved && !newTab ? missing : others) await ext.tabs.create({ url, active: false });
  if (!isHereSaved && !newTab) await ext.tabs.update({ url: first });
};

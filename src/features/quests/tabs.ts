import { ext, isWebUrl } from '../../platform/browser';
import type { Change, Db } from '../../storage/db';
import type { Quest, SavedTab } from '../../storage/schema';
import { createQuest, markResumed, parkInto } from './model';

export interface OpenTab extends SavedTab {
  id: number;
}

const usable = (t: chrome.tabs.Tab): OpenTab[] =>
  t.id !== undefined && isWebUrl(t.url) ? [{ id: t.id, url: t.url, title: t.title || t.url }] : [];

/** Works from the toolbar popup without any permission prompt. */
export const currentTab = async (): Promise<OpenTab | null> => {
  const [tab] = (await ext?.tabs.query({ active: true, currentWindow: true })) ?? [];
  return tab ? (usable(tab)[0] ?? null) : null;
};

/** Needs the optional `tabs` permission. Pinned tabs are left alone. */
export const windowTabs = async (): Promise<OpenTab[]> =>
  ((await ext?.tabs.query({ currentWindow: true, pinned: false })) ?? []).flatMap(usable);

export const canSeeAllTabs = async (): Promise<boolean> =>
  (await ext?.permissions.contains({ permissions: ['tabs'] })) ?? false;

export interface ParkRequest {
  /** null starts a new quest. */
  questId: string | null;
  title: string;
  step: string;
  tabs: OpenTab[];
}

/** Saves first. Tabs are closed only after the save has succeeded. */
export const park = async (db: Db, { questId, title, step, tabs }: ParkRequest): Promise<Change> => {
  // A tab may have moved on while the form was open. Save where it is now, and close only what is saved.
  const now = new Map(((await ext?.tabs.query({ currentWindow: true })) ?? []).map((t) => [t.id, t]));
  const closing = new Set<number>();
  const saved = tabs.map((t): SavedTab => {
    const live = now.get(t.id);
    const url = live?.pendingUrl || live?.url || t.url;
    if (live && isWebUrl(url)) closing.add(t.id);
    return url !== t.url && isWebUrl(url) ? { url, title: live?.title || url } : { url: t.url, title: t.title };
  });
  const change = await db.tx(questId ? parkInto(questId, saved, step) : createQuest({ title, step, tabs: saved }));
  if (!change) throw new Error('That quest no longer exists.');
  if (!ext || !closing.size) return change;
  const open = await ext.tabs.query({ currentWindow: true });
  // Closing every tab would close the browser window.
  if (open.every((t) => closing.has(t.id!))) await ext.tabs.create({});
  await ext.tabs.remove([...closing]);
  return change;
};

/**
 * Opens the first tab in place of `replaceTabId` (or the current page) and the rest behind it.
 * With the `tabs` permission, pages already open in this window are not opened again.
 */
export const resume = async (db: Db, quest: Quest, replaceTabId?: number): Promise<void> => {
  const urls = quest.tabs.map((t) => t.url).filter(isWebUrl);
  const open = new Map((await canSeeAllTabs()) ? (await windowTabs()).map((t) => [t.url, t.id]) : []);
  const [first, ...rest] = urls.filter((u) => !open.has(u));
  await db.tx(markResumed(quest.id));
  if (!first) {
    const id = open.get(urls[0] ?? '');
    if (id !== undefined) await ext!.tabs.update(id, { active: true });
    return;
  }
  if (!ext) return void window.open(first, '_blank');
  for (const url of rest) await ext.tabs.create({ url, active: false });
  if (replaceTabId !== undefined) await ext.tabs.update(replaceTabId, { url: first });
  else await ext.tabs.update({ url: first });
};

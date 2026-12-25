import { addTabs, createQuest, currentQuest } from '@/domain/quests';
import { isWebUrl } from '@/platform/url';
import { db } from '@/storage/store';
import { type ExtensionApi, toolbarButton } from './api';

const MENU_ID = 'save-page';
const CONFIRMATION_MS = 1500;

/** Right-click a page to save it to the current quest, or to a new one if there is none. */
export const startContextMenu = (api: ExtensionApi, ready: Promise<unknown>): void => {
  const button = toolbarButton(api);

  const confirmOnBadge = async (tabId: number | undefined) => {
    const tab = tabId === undefined ? {} : { tabId };
    await button.setBadgeText({ ...tab, text: '+1' });
    setTimeout(() => {
      // null, not '': an empty text would keep hiding the reminder count on this tab. Missing from the types.
      const clear = { ...tab, text: null } as unknown as chrome.action.BadgeTextDetails;
      button.setBadgeText(clear).catch(() => {}); // The tab may be gone by now.
    }, CONFIRMATION_MS);
  };

  const addMenu = () =>
    api.contextMenus.create({
      id: MENU_ID,
      title: 'Save this page to your current quest',
      contexts: ['page'],
      documentUrlPatterns: ['http://*/*', 'https://*/*'],
    });
  // Firefox forgets the menu whenever the browser closes. Chrome and Edge keep it, and refuse a second one.
  if (__BROWSER__ === 'firefox') addMenu();
  else api.runtime.onInstalled.addListener(() => api.contextMenus.removeAll(addMenu));

  api.contextMenus.onClicked.addListener(async (info, tab) => {
    const url = tab?.url ?? info.pageUrl;
    if (info.menuItemId !== MENU_ID || !isWebUrl(url)) return;
    await ready;
    const page = { url, title: tab?.title || url };
    await db.update((state) => {
      const current = currentQuest(state);
      const save = current ? addTabs(current.id, [page]) : createQuest({ title: page.title, tabs: [page] });
      return save(state);
    });
    await confirmOnBadge(tab?.id);
  });
};

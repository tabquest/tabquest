/**
 * Background worker: reminders, the toolbar badge, right-click saving and address bar search.
 * It cannot read localStorage, so it never runs the v1 move; a new tab or the popup does that.
 */
import { nextReminder, ringing } from '../features/library/tasks';
import { activeQuests, createQuest, findQuests, nextStep, parkInto } from '../features/quests/model';
import { resume } from '../features/quests/tabs';
import { ext, isWebUrl } from '../platform/browser';
import { openArea } from '../storage/area';
import { Db } from '../storage/db';

const api = ext!;
const db = new Db(openArea());
const ready = db.load();
const action = api.action ?? (api as unknown as { browserAction: typeof chrome.action }).browserAction;

const refresh = async () => {
  await ready;
  const s = db.getState();
  const now = Date.now();
  const focusOver = !!s.focus && s.focus.endsAt <= now;
  const count = ringing(s, now).length;
  await action.setBadgeBackgroundColor({ color: '#ff5a36' });
  await action.setBadgeText({ text: count ? String(count) : focusOver ? '✓' : '' });

  const next = [nextReminder(s, now), s.focus && !focusOver ? s.focus.endsAt : null]
    .filter((t) => t !== null)
    .sort((a, b) => a - b)[0];
  if (next) await api.alarms.create('next', { when: next + 500 });
  else await api.alarms.clear('next');
};

db.subscribe(() => void refresh());
api.alarms.onAlarm.addListener(() => void refresh());
api.runtime.onStartup.addListener(() => void refresh());

const MENU = 'park-page';
api.runtime.onInstalled.addListener(() => {
  void refresh();
  api.contextMenus.removeAll(() =>
    api.contextMenus.create({
      id: MENU,
      title: 'Save this page to your current quest',
      contexts: ['page'],
      documentUrlPatterns: ['http://*/*', 'https://*/*'],
    }),
  );
});
api.contextMenus.onClicked.addListener(async (info, tab) => {
  const url = tab?.url ?? info.pageUrl;
  if (info.menuItemId !== MENU || !isWebUrl(url)) return;
  await ready;
  const page = { url, title: tab?.title || url };
  await db.tx((s) => {
    const current = activeQuests(s)[0];
    return current
      ? parkInto(current.id, [page])(s)
      : createQuest({ title: page.title, tabs: [page] })(s);
  });
  await action.setBadgeText({ text: '+1', tabId: tab?.id });
  // null, not '': an empty text would keep hiding the reminder count on this tab.
  setTimeout(() => void action.setBadgeText({ text: null as never, tabId: tab?.id }).catch(() => {}), 1500);
});

// Type "tq" and a space in the address bar.
const plain = __BROWSER__ === 'firefox';
const safe = (t: string) => (plain ? t : t.replace(/[<>&'"]/g, (c) => `&#${c.charCodeAt(0)};`));
api.omnibox.setDefaultSuggestion({ description: 'Resume a TabQuest quest' });
api.omnibox.onInputChanged.addListener(async (text, suggest) => {
  await ready;
  suggest(
    findQuests(db.getState(), text)
      .slice(0, 6)
      .map((q) => ({
        content: `#${q.id}`,
        description: safe(`${q.title}: ${nextStep(q)?.text ?? (q.status === 'done' ? 'finished' : 'no next step yet')} (${q.tabs.length} tabs)`),
      })),
  );
});
api.omnibox.onInputEntered.addListener(async (text) => {
  await ready;
  const s = db.getState();
  const quest = text.startsWith('#') ? s.quest[text.slice(1)] : findQuests(s, text)[0];
  if (quest?.tabs.length) await resume(db, quest);
  else await api.tabs.update({ url: api.runtime.getURL('index.html') });
});

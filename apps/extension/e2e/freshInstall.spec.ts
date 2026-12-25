// A brand new install: the features a first-time user meets, with ordinary and extreme content.
import assert from 'node:assert/strict';
import { expect, type Page, test } from '@playwright/test';
import { measureContrast } from './support/contrast';
import { ExtensionBrowser, readStorage, type StoredItems, takeShot, writeStorage } from './support/extension';
import { localTimeIn, makeLink, makeQuest, makeTask } from './support/records';

// Each test carries on from the one before, like a person using the page.
test.describe.configure({ mode: 'serial' });

const browser = new ExtensionBrowser();
let page: Page;

const badgeText = () => browser.worker.evaluate(() => chrome.action.getBadgeText({}));

const waitUntil = async (what: string, isTrue: () => Promise<unknown>) => {
  for (let attempt = 0; attempt < 40; attempt++) {
    if (await isTrue()) return;
    await new Promise((resolve) => setTimeout(resolve, 100));
  }
  assert.fail(`never happened: ${what}`);
};

/** Runs in the page. Waits for the first paint if it has not happened yet. */
const firstPaintTime = () =>
  new Promise<number>((resolve) => {
    new PerformanceObserver((list) => {
      for (const entry of list.getEntriesByName('first-contentful-paint')) resolve(entry.startTime);
    }).observe({ type: 'paint', buffered: true });
  });

test.beforeAll(async () => {
  browser.installBuild();
  await browser.launch();
  page = await browser.openPage();
});
test.afterAll(() => browser.dispose());

test('the welcome is three pages, then the tour, once', async () => {
  const next = page.getByRole('button', { name: 'Next', exact: true });
  await page.getByRole('heading', { name: 'Welcome to TabQuest' }).waitFor();
  await takeShot(page, 'welcome');
  assert.deepEqual((await measureContrast(page)).bad, []);
  await next.click();
  await page.getByRole('dialog').getByLabel('Quest').waitFor();
  await next.click();
  const firstTheme = page.getByRole('radiogroup', { name: 'Theme' }).getByRole('radio').first();
  await expect(firstTheme).toHaveAccessibleName('Violet');
  await expect(firstTheme).toBeChecked();
  await page.getByText('Forest', { exact: true }).click();
  await page.waitForFunction(() => document.documentElement.style.getPropertyValue('--h') === '168');
  await page.getByText('Alpine', { exact: true }).click();
  await page.getByRole('button', { name: 'Show me around' }).click();
  await page.getByRole('dialog', { name: 'Your quest' }).waitFor();
  await page.getByRole('button', { name: 'End tour' }).click();
  await page.reload();
  await page.getByRole('heading', { name: 'What are you working on?' }).waitFor();
  assert.equal(await page.getByRole('dialog').count(), 0, 'the welcome came back');
});

test('day and year in progress are on from the start; nothing is marked "New" on a new install', async () => {
  await page.getByRole('img', { name: /Day in progress: \d+%/ }).waitFor();
  await page.getByRole('img', { name: /Year in progress: \d+%/ }).waitFor();
  assert.equal(await page.getByText('New', { exact: true }).count(), 0);
});

test('a new install shows one question, no move notice, and saves no v1 keys', async () => {
  await page.getByRole('heading', { name: 'What are you working on?' }).waitFor();
  assert.equal(await page.getByText('with all your data').count(), 0);
  assert.deepEqual(await page.evaluate(() => Object.keys(localStorage).sort()), [
    'tq2:look',
    'tq2:scene',
    'tq2:weather',
  ]);
  await takeShot(page, 'fresh');
});

test('quick entry stays available at the end of a long task list', async () => {
  const plan = page.getByRole('region', { name: 'Tasks' });
  await plan.getByText('No tasks for today').waitFor();
  const tasks = Array.from({ length: 10 }, (_, index) =>
    makeTask(`plan${index}`, { title: `Task ${index}` }),
  );
  await writeStorage(page, Object.fromEntries(tasks.map((task) => [`task:${task.id}`, task])));
  const last = plan.getByRole('checkbox').last();
  await last.waitFor();
  assert.equal(await plan.getByRole('checkbox').count(), tasks.length);
  await last.scrollIntoViewIfNeeded();
  await plan.getByLabel('Quick task').fill('Pick up film');
  await plan.getByRole('button', { name: 'Add', exact: true }).click();
  await expect(plan.getByRole('checkbox', { name: 'Pick up film' })).toBeInViewport();
  const saved = await readStorage(page);
  const keys = Object.keys(saved).filter(
    (key) => key.startsWith('task:plan') || saved[key]?.title === 'Pick up film',
  );
  await page.evaluate((items) => chrome.storage.local.remove(items), keys);
  await plan.getByText('No tasks for today').waitFor();
});

test('Chennai is shown on first run and clearing it turns off weather requests', async () => {
  await page.getByText('Chennai', { exact: true }).waitFor();
  await page.getByText('29°', { exact: true }).waitFor();
  await page.route('https://tabquest.val.run/**', (route) => route.fulfill({ json: {} }), { times: 1 });
  await page.route('https://api.open-meteo.com/**', (route) =>
    route.fulfill({
      json: { current: { temperature_2m: 26.2 } },
      headers: { 'access-control-allow-origin': '*' },
    }),
  );
  await page.evaluate(() => localStorage.removeItem('tq2:weather'));
  await page.reload();
  await page.getByText('26°', { exact: true }).waitFor();
  await page.getByRole('link', { name: 'Weather by Open-Meteo' }).waitFor();
  await page.getByRole('button', { name: 'Settings' }).click();
  const city = page.getByLabel('Weather city');
  await expect(city).toHaveValue('Chennai');
  await city.clear();
  await city.press('Enter');
  await page.getByText('Chennai', { exact: true }).waitFor({ state: 'detached' });
  await page.evaluate(() => localStorage.removeItem('tq2:weather'));
  const calls: string[] = [];
  page.on('request', (request) => {
    if (/^https?:/.test(request.url())) calls.push(request.url());
  });
  await page.reload();
  await page.waitForTimeout(400);
  assert.deepEqual(calls, []);
});

test('"Not now" leaves a plain search page, and a quest can still be started', async () => {
  await page.getByRole('button', { name: 'Not now' }).click();
  await page.getByRole('heading', { name: 'What are you' }).waitFor({ state: 'detached' });
  await takeShot(page, 'not-now');
  assert.deepEqual((await measureContrast(page)).bad, []);
  await page.reload();
  await page.getByRole('button', { name: 'Start a quest' }).click();
  await page.getByRole('dialog').getByLabel('What are you trying to finish?').waitFor();
  await page.keyboard.press('Escape');
  const { settings } = await readStorage(page);
  await writeStorage(page, { settings: { ...settings, hideStart: false } });
  await page.getByRole('heading', { name: 'What are you' }).waitFor();
});

test('favourites: suggestion, bad address refused, javascript: refused, drag to reorder', async () => {
  await page.getByRole('button', { name: 'Edit favourites' }).click();
  const box = page.getByRole('dialog');
  const rows = box.getByRole('listitem');
  await expect(rows).toHaveCount(5);
  await box.getByRole('button', { name: 'Claude', exact: true }).click();
  await box.getByRole('button', { name: 'Edit Claude' }).click();
  await box.getByLabel('Name', { exact: true }).fill('Work');
  await box.getByLabel('Address').fill('work.example');
  await box.getByRole('button', { name: 'Save changes' }).click();
  await box.getByRole('button', { name: 'Edit Work' }).click();
  const saved = Object.entries(await readStorage(page)).find(([, item]) => item?.name === 'Work');
  assert.ok(saved);
  // Another tab changes the address while this form is open.
  await writeStorage(page, { [saved[0]]: { ...saved[1], url: 'https://moved.example' } });
  await box.getByLabel('Name', { exact: true }).fill('Office');
  await box.getByRole('button', { name: 'Save changes' }).click();
  await rows.filter({ hasText: 'Office' }).getByText('moved.example').waitFor();
  await writeStorage(page, { [saved[0]]: saved[1] });
  await rows.filter({ hasText: 'work.example' }).dragTo(rows.first());
  await expect(rows.first()).toContainText('Work');
  await box.getByRole('button', { name: 'Move Work down' }).click();
  await expect(rows.first()).toContainText('Gmail');
  assert.ok(await box.locator('header + div').evaluate((e) => e.scrollWidth <= e.clientWidth));
  await box.getByLabel('Address').fill('javascript:alert(1)');
  await box.getByRole('button', { name: 'Add', exact: true }).click();
  await box.getByText('not a web address').waitFor();
  await page.keyboard.press('Escape');
  await page.waitForFunction(() => !document.querySelector('[role="dialog"]')); // Gone from the page, not just hidden.
  const nav = page.getByRole('navigation');
  await expect(nav.getByRole('link', { name: 'Work' })).toHaveAttribute('href', 'https://work.example');
  await nav.getByRole('link', { name: 'GitHub' }).dragTo(nav.getByRole('link', { name: 'Gmail' }));
  await waitUntil(
    'GitHub first',
    async () => (await nav.getByRole('link').first().getAttribute('aria-label')) === 'GitHub',
  );
  await page.reload();
  await expect(nav.getByRole('link').first()).toHaveAccessibleName('GitHub');
  await expect(nav.getByRole('link', { name: 'Work' })).toHaveAttribute('href', 'https://work.example');
});

test('a due reminder shows on the page and on the badge, and clears when dismissed', async () => {
  await writeStorage(page, { 'task:r1': makeTask('r1', { title: 'Call the bank', due: localTimeIn(-1) }) });
  await page.getByRole('alert').getByText('Call the bank').waitFor();
  await waitUntil('badge 1', async () => (await badgeText()) === '1');
  await takeShot(page, 'reminder');
  await page.getByRole('alert').getByRole('button', { name: 'Dismiss' }).click();
  await waitUntil('badge empty', async () => (await badgeText()) === '');
});

test('a future reminder sets a browser alarm, so it works with no tab open', async () => {
  await writeStorage(page, { 'task:r2': makeTask('r2', { title: 'Later', due: localTimeIn(60) }) });
  await waitUntil('alarm', () => browser.worker.evaluate(() => chrome.alarms.get('next')));
});

test('focus timer counts down, survives a reload, stops', async () => {
  await page.getByLabel('Quest', { exact: true }).fill('Write the report');
  await page.getByRole('button', { name: 'Start quest' }).click();
  await page.getByRole('heading', { name: 'What is the next step?' }).waitFor();
  await page.getByRole('button', { name: 'Save open tabs here' }).waitFor();
  await takeShot(page, 'no-step');
  await page.getByRole('textbox', { name: 'Next step' }).fill('Outline it');
  await page.keyboard.press('Enter');
  await page.getByRole('heading', { name: 'Outline it' }).waitFor();
  await page.getByRole('button', { name: 'Focus 25 min' }).click();
  await page.getByRole('button', { name: /(25:00|24:\d\d)/ }).waitFor();
  await page.reload();
  const stop = page.getByRole('button', { name: /(25:00|24:\d\d)/ });
  // Ticking the last step must not hide the Stop button of a running timer.
  await page.getByRole('button', { name: 'Step done' }).click();
  await page.getByRole('heading', { name: /All steps done/ }).waitFor();
  await stop.waitFor();
  await page.getByRole('button', { name: 'Undo' }).click();
  await page.getByRole('heading', { name: 'Outline it' }).waitFor();
  await stop.click();
  await page.getByRole('button', { name: 'Focus 25 min' }).waitFor();
});

test('the editor keeps its quest when another becomes current; deleting a focused quest stops its timer', async () => {
  await page.getByRole('button', { name: 'Focus 25 min' }).click();
  await page.getByRole('button', { name: 'Edit quest' }).click();
  await writeStorage(page, { 'quest:b1': makeQuest('b1', { title: 'Quest B', rank: -99 }) });
  await page.getByText('Quest B').first().waitFor();
  await page.getByRole('dialog').getByLabel('Notes').fill('for the report');
  await page.getByRole('dialog').getByRole('button', { name: 'Save' }).click();
  await page.getByRole('dialog').waitFor({ state: 'detached' });
  const all = Object.values(await readStorage(page));
  assert.equal(all.find((x) => x.title === 'Write the report').note, 'for the report');
  assert.equal(all.find((x) => x.id === 'b1').note, '');
  await page.getByRole('button', { name: 'Write the report' }).click();
  await page.getByRole('button', { name: 'Edit quest' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Delete' }).click();
  await waitUntil('timer gone', async () => !(await readStorage(page)).focus);
  await page.getByRole('button', { name: 'Undo' }).last().click();
  await page.getByText('Write the report').first().waitFor();
  await page.evaluate(() => chrome.storage.local.remove('quest:b1'));
  assert.equal(
    await page.getByRole('button', { name: 'Library' }).count(),
    1,
    'the page was drawn more than once',
  );
});

test('a fourth quest says which one it moved to waiting', async () => {
  const older = (id: string, rank: number) => makeQuest(id, { title: `Older ${id}`, rank });
  await writeStorage(page, { 'quest:p1': older('p1', 50), 'quest:p2': older('p2', 60) });
  await page.getByText('Older p2').waitFor();
  await page.getByRole('button', { name: 'New quest' }).click();
  await page.getByLabel('What are you trying to finish?').fill('Number four');
  await page.getByRole('button', { name: 'Start quest' }).click();
  await page.getByText('“Older p2” is now waiting').waitFor();
  await page.evaluate(async () => {
    const all: Record<string, { title?: string }> = await chrome.storage.local.get(null);
    const isOther = (key: string) => key.startsWith('quest:') && all[key]?.title !== 'Write the report';
    await chrome.storage.local.remove(Object.keys(all).filter(isOther));
  });
  await page.getByText('Write the report').first().waitFor();
});

test('bookmark, note, list and task can be made; deleting a list keeps its tasks', async () => {
  await page.getByRole('button', { name: 'Library' }).click();
  const lib = page.getByRole('dialog', { name: 'Library', includeHidden: true });
  await lib.getByRole('button', { name: 'Add bookmark' }).click();
  await page.getByLabel('Address').fill('example.com/a');
  await page.getByRole('dialog').last().getByRole('button', { name: 'Save' }).click();
  await lib.getByRole('link', { name: 'example.com' }).waitFor();
  await lib.getByRole('tab', { name: 'Notes' }).click();
  await lib.getByRole('button', { name: 'New note' }).click();
  await page.getByRole('textbox', { name: 'Text' }).fill('remember (this');
  await page.getByRole('dialog').last().getByRole('button', { name: 'Save' }).click();
  await lib.getByRole('button', { name: 'Untitled note' }).waitFor();
  await lib.getByRole('tab', { name: 'Lists' }).click();
  await lib.getByLabel('New list').fill('Home');
  await page.keyboard.press('Enter');
  await lib.getByRole('button', { name: /^Home/ }).waitFor();
  await lib.getByLabel('New task').fill('Fix the tap');
  await page.keyboard.press('Enter');
  await lib.getByRole('button', { name: 'Fix the tap', exact: true }).waitFor();
  await lib.getByRole('button', { name: /^Home/ }).hover();
  await lib.getByRole('button', { name: 'Delete Home' }).click();
  await lib.getByRole('button', { name: 'Undo' }).click();
  await lib.getByRole('button', { name: /^Home\s*1/ }).hover();
  await lib.getByRole('button', { name: 'Delete Home' }).click();
  await lib.getByRole('button', { name: /^Inbox/ }).click();
  await lib.getByRole('button', { name: 'Fix the tap', exact: true }).waitFor();

  const newTask = lib.getByLabel('New task');
  await newTask.fill('Pay rent tomorrow 9am');
  await lib.getByRole('button', { name: /^Overdue/ }).click();
  await newTask.waitFor({ state: 'detached' });
  await lib.getByRole('button', { name: /^Today/ }).click();
  assert.equal(await newTask.inputValue(), 'Pay rent tomorrow 9am', 'the draft survives switching lists');
  await page.keyboard.press('Escape');
});

test('Today reads a typed date, and uses today when there is none', async () => {
  await page.getByRole('button', { name: 'Library' }).click();
  const lib = page.getByRole('dialog').first();
  await lib.getByRole('tab', { name: 'Lists' }).click();
  await lib.getByRole('button', { name: /^Today/ }).click();
  const savedTask = async (title: string) =>
    Object.values(await readStorage(page)).find((item) => item.title === title);
  for (const text of ['Pay rent tomorrow 9am', 'Water plants']) {
    await lib.getByLabel('New task').fill(text);
    await page.keyboard.press('Enter');
    await waitUntil('form cleared', async () => !(await lib.getByLabel('New task').inputValue()));
  }
  assert.match((await savedTask('Pay rent')).due, /T09:00$/);
  assert.equal((await savedTask('Water plants')).due.length, 10);
  await page.keyboard.press('Escape');
});

test('browser bookmarks import once, folders become collections', async () => {
  await browser.worker.evaluate(async () => {
    const f = await chrome.bookmarks.create({ title: 'Reading' });
    await chrome.bookmarks.create({ parentId: f.id, title: 'An article', url: 'https://article.example/' });
    await chrome.bookmarks.create({ parentId: f.id, title: 'Script', url: 'javascript:void 0' });
  });
  await page.getByRole('button', { name: 'Settings' }).click();
  await page.getByRole('tab', { name: 'Your data' }).click();
  await page.getByRole('button', { name: 'Import browser bookmarks' }).click();
  await page.getByText('1 bookmark imported').waitFor();
  await page.getByRole('button', { name: 'Import browser bookmarks' }).click();
  await page.getByText('0 bookmarks imported').waitFor();
  const data = Object.values(await readStorage(page));
  assert.ok(
    data.some((x) => x.title === 'Reading') && data.some((x) => x.url === 'https://article.example/'),
  );
  await page.keyboard.press('Escape');
});

test('own photo: saved small, shown after reload, removable; a non-picture is refused', async () => {
  // Half black, half white: the hardest picture to put text on.
  const png = Buffer.from(
    await page.evaluate(async () => {
      const canvas = new OffscreenCanvas(1600, 900);
      const context = canvas.getContext('2d');
      if (!context) throw new Error('No canvas.');
      context.fillRect(0, 0, 1600, 900);
      context.fillStyle = '#fff';
      for (let i = 0; i < 4; i++) context.fillRect(i * 400, 0, 200, 900);
      return [...new Uint8Array(await (await canvas.convertToBlob()).arrayBuffer())];
    }),
  );
  await page.getByRole('button', { name: 'Customise' }).click();
  const pick = page.locator('input[accept="image/*"]');
  await pick.setInputFiles({ name: 'x.png', mimeType: 'image/png', buffer: Buffer.from('nope') });
  await page.getByText('not a picture').waitFor();
  await pick.setInputFiles({ name: 'p.png', mimeType: 'image/png', buffer: png });
  await page.getByRole('button', { name: 'Remove photo' }).waitFor();
  await expect(page.getByLabel('Photo blur')).toHaveValue('2');
  assert.ok(
    await page
      .getByText('Blur', { exact: true })
      .evaluate((e) => e.clientHeight <= parseFloat(getComputedStyle(e).lineHeight) + 1),
  );
  await page.reload();
  await page.locator('[style*="blob:"]').waitFor({ state: 'attached' });
  for (const look of ['Day', 'Dusk', 'Night']) {
    await page.getByRole('button', { name: 'Customise' }).click();
    await page.getByText(look, { exact: true }).click();
    await page.keyboard.press('Escape');
    await page.waitForFunction(() => !document.querySelector('[role="dialog"]'));
    await page.waitForTimeout(400); // the wash is measured from the picture
    await takeShot(page, `photo-${look}`);
    assert.deepEqual((await measureContrast(page)).bad, [], look);
    const wash = await page
      .locator('[style*="blob:"] + div')
      .evaluate((element) => Number(getComputedStyle(element).opacity));
    assert.ok(wash < 0.8, `the picture is hidden: ${look} ${wash}`);
  }
  await page.getByRole('button', { name: 'Customise' }).click();
  await page.getByRole('button', { name: 'Remove photo' }).click();
  await page.locator('[style*="blob:"]').waitFor({ state: 'detached' });
  await page.keyboard.press('Escape');
});

// Tests cannot open browser menus or the address bar, so these fire the same events the browser would.
test('right-click saves a page in the current quest; "tq" finds that quest and resumes it', async () => {
  const url = browser.siteUrl('menu');
  await browser.worker.evaluate((pageUrl) => {
    // @ts-expect-error dispatch is missing from the types.
    chrome.contextMenus.onClicked.dispatch(
      { menuItemId: 'save-page', pageUrl },
      { url: pageUrl, title: 'From the menu' },
    );
  }, url);
  await page.getByRole('button', { name: 'Resume 1 tab' }).waitFor();
  const found = await browser.worker.evaluate(
    () =>
      new Promise<chrome.omnibox.SuggestResult[]>((resolve) => {
        // @ts-expect-error dispatch is missing from the types.
        chrome.omnibox.onInputChanged.dispatch('report', resolve);
      }),
  );
  assert.equal(found.length, 1);
  assert.match(found[0]?.description ?? '', /Write the report/);
  const tab = await browser.context.newPage();
  await tab.bringToFront();
  await browser.worker.evaluate((content) => {
    // @ts-expect-error dispatch is missing from the types.
    chrome.omnibox.onInputEntered.dispatch(content, 'currentTab');
  }, found[0]?.content);
  await tab.waitForURL(url);
  // Alt+Enter asks for a new tab, so the page in front must stay.
  await tab.goto(browser.siteUrl('reading'));
  await tab.bringToFront();
  const opened = browser.context.waitForEvent('page');
  await browser.worker.evaluate((content) => {
    // @ts-expect-error dispatch is missing from the types.
    chrome.omnibox.onInputEntered.dispatch(content, 'newForegroundTab');
  }, found[0]?.content);
  const fresh = await opened;
  await fresh.waitForURL(url);
  assert.equal(tab.url(), browser.siteUrl('reading'));
  await fresh.close();
  await tab.close();
});

test("resuming while on one of the quest's pages keeps that page and opens the missing one", async () => {
  const [here, missing] = [browser.siteUrl('here'), browser.siteUrl('missing')];
  const tabs = [here, missing].map((address) => ({ url: address, title: address }));
  await writeStorage(page, { 'quest:two': makeQuest('two', { title: 'Two pages', rank: 90, tabs }) });
  const tab = await browser.context.newPage();
  await tab.goto(here);
  await tab.bringToFront();
  const opened = browser.context.waitForEvent('page');
  await browser.worker.evaluate(() => {
    // @ts-expect-error dispatch is missing from the types.
    chrome.omnibox.onInputEntered.dispatch('#two', 'currentTab');
  });
  const other = await opened;
  await other.waitForURL(missing);
  assert.equal(tab.url(), here);
  await other.close();
  await tab.close();
  await page.evaluate(() => chrome.storage.local.remove('quest:two'));
});

test('weather: changing the city requests one reading and keeps it for the next tab', async () => {
  let asked = 0;
  await page.route('https://tabquest.val.run/**', (route) => {
    asked++;
    return route.fulfill({
      json: { name: 'Pune', main: { temp: 300.15 }, sys: { country: 'IN' } },
      headers: { 'access-control-allow-origin': '*' },
    });
  });
  await page.getByRole('button', { name: 'Settings' }).click();
  await page.getByLabel('Weather city').fill('Pune');
  await page.keyboard.press('Enter');
  await page.getByText('27°').waitFor();
  await page.reload();
  await page.getByText('27°').waitFor();
  assert.equal(asked, 1);
});

test('extreme content: long words, 12 steps, 40 tasks, 1000 bookmarks', async () => {
  const long = 'Averyveryverylongwordwithoutanyspaces'.repeat(4);
  const items: StoredItems = {};
  for (let i = 0; i < 1000; i++)
    items[`link:l${i}`] = makeLink(`l${i}`, {
      title: `Site ${i} ${i % 9 ? '' : long}`,
      url: `https://s${i}.example`,
      tags: ['t'],
    });
  for (let i = 0; i < 40; i++) items[`task:t${i}`] = makeTask(`t${i}`, { title: `${i} ${long}` });
  const steps = Array.from({ length: 12 }, (_, i) => ({ id: `s${i}`, text: `${i} ${long}`, done: i < 3 }));
  items['quest:q1'] = makeQuest('q1', { title: long, rank: -99, note: long, steps });
  await writeStorage(page, items);
  await page.getByRole('button', { name: 'Library', exact: true }).click();
  const library = page.getByRole('dialog', { name: 'Library' });
  await library.getByRole('tab', { name: 'Bookmarks' }).click();
  await library.getByRole('link').first().waitFor();
  for (const width of [1920, 390]) {
    await page.setViewportSize({ width, height: 900 });
    assert.ok(
      await library.locator('header + div').evaluate((e) => e.scrollWidth <= e.clientWidth),
      `Library overflows at ${width}`,
    );
  }
  await page.keyboard.press('Escape');
  await library.waitFor({ state: 'detached' });
  for (const width of [1366, 800]) {
    await page.setViewportSize({ width, height: 768 });
    const over = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
    await takeShot(page, `extreme-${width}`);
    assert.ok(over <= 0, `${width} wide overflows sideways by ${over}`);
    for (const look of ['day', 'dusk', 'night']) {
      await page.evaluate((scene) => {
        document.documentElement.dataset.scene = scene;
      }, look);
      await page.waitForTimeout(160);
      assert.deepEqual((await measureContrast(page)).bad, [], `${look} at ${width}`);
    }
  }
  await page.setViewportSize({ width: 1366, height: 768 });
});

test('first paint and time to usable, with those 1000 bookmarks', async () => {
  const cdp = await browser.context.newCDPSession(page);
  for (const rate of [1, 4]) {
    await cdp.send('Emulation.setCPUThrottlingRate', { rate });
    const paint: number[] = [];
    const ready: number[] = [];
    for (let i = 0; i < 7; i++) {
      await page.goto(browser.newTabUrl());
      await page.getByRole('heading', { level: 1 }).waitFor();
      ready.push(await page.evaluate(() => performance.now()));
      paint.push(await page.evaluate(firstPaintTime));
    }
    const median = (times: number[]) => Math.round(times.sort((a, b) => a - b)[3] ?? 0);
    console.log(`     CPU ${rate}x slower: first paint ${median(paint)} ms, usable ${median(ready)} ms`);
  }
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 1 });
});

test('an unreadable record is reported and never overwritten', async () => {
  await writeStorage(page, { 'quest:bad': 42 });
  await page.getByRole('button', { name: 'Settings' }).click();
  await page.getByRole('tab', { name: 'Your data' }).click();
  await page.getByText('1 saved item cannot be read').waitFor();
  assert.equal((await readStorage(page))['quest:bad'], 42);
});

test('a task in an unreadable list shows in the Inbox and keeps its list when ticked off', async () => {
  const task = { id: 'kept', title: 'Still here', listId: 'broken', createdAt: 1, updatedAt: 1 };
  await writeStorage(page, { 'list:broken': 42, 'task:kept': task });
  await page.reload(); // closes Settings
  await page.getByRole('checkbox', { name: 'Still here' }).click();
  await expect
    .poll(async () => (await readStorage(page))['task:kept'])
    .toMatchObject({ listId: 'broken', doneAt: expect.any(Number) });
});

test('no errors on any page', async () => {
  assert.deepEqual(browser.errors, []);
});

test('Finish setup keeps one quest after going back, without starting the tour', async () => {
  const fresh = new ExtensionBrowser();
  try {
    fresh.installBuild();
    await fresh.launch();
    const tab = await fresh.openPage();
    const dialog = tab.getByRole('dialog', { name: 'Welcome' });
    const next = dialog.getByRole('button', { name: 'Next', exact: true });
    await next.click();
    await dialog.getByLabel('Quest', { exact: true }).fill('Kyoto trip');
    await dialog.getByLabel('Next step').fill('Look up trains');
    await next.click();
    await dialog.getByRole('button', { name: 'Back' }).click();
    await dialog.getByLabel('Next step').fill('Compare ticket prices');
    await next.click();
    await dialog.getByRole('button', { name: 'Finish setup' }).click();
    await tab.getByRole('heading', { name: 'Compare ticket prices' }).waitFor();
    assert.equal(await tab.getByRole('dialog').count(), 0);
    await tab.reload();
    await tab.getByRole('heading', { name: 'Compare ticket prices' }).waitFor();
    const data = await readStorage(tab);
    assert.equal(Object.keys(data).filter((key) => key.startsWith('quest:')).length, 1);
    assert.equal(data.meta.welcomed, true);
    assert.deepEqual(fresh.errors, []);
  } finally {
    await fresh.dispose();
  }
});

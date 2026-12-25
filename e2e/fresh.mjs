// A brand new install: the features a first-time user meets, with ordinary and extreme content.
import assert from 'node:assert/strict';
import { lowContrast } from './contrast.mjs';
import { setup, stored } from './lib.mjs';

const t = setup();
const { open, shot, step } = t;
const badge = () => t.worker.evaluate(() => chrome.action.getBadgeText({}));
const until = async (what, test) => {
  for (let i = 0; i < 40; i++, await new Promise((r) => setTimeout(r, 100))) if (await test()) return;
  assert.fail(`never happened: ${what}`);
};
const base = (id) => ({ id, createdAt: Date.now(), updatedAt: Date.now() });

try {
  t.install();
  await t.launch();
  let page = await open();

  await step('a new install shows one question, no move notice, and saves no v1 keys', async () => {
    await page.getByRole('heading', { name: 'What are you in the middle of?' }).waitFor();
    assert.equal(await page.getByText('Your data is all here').count(), 0);
    assert.deepEqual(await page.evaluate(() => Object.keys(localStorage)), ['tq2:scene']);
    await shot(page, 'fresh');
  });
  await step('contacts no server until asked', async () => {
    const calls = [];
    page.on('request', (r) => /^https?:/.test(r.url()) && calls.push(r.url()));
    await page.reload();
    await page.waitForTimeout(400);
    assert.deepEqual(calls, []);
  });
  await step('"Not now" leaves a plain search page, and a quest can still be started', async () => {
    await page.getByRole('button', { name: 'Not now' }).click();
    await page.getByRole('heading', { name: 'What are you' }).waitFor({ state: 'detached' });
    await shot(page, 'not-now');
    assert.deepEqual((await lowContrast(page)).bad, []);
    await page.reload();
    await page.getByRole('button', { name: 'Start a quest' }).click();
    await page.getByRole('dialog').getByLabel('What are you trying to finish?').waitFor();
    await page.keyboard.press('Escape');
    await page.evaluate(async () => chrome.storage.local.set({ settings: { ...(await chrome.storage.local.get('settings')).settings, hideStart: false } }));
    await page.getByRole('heading', { name: 'What are you' }).waitFor();
  });
  await step('favourites: suggestion, bad address refused, javascript: refused, drag to reorder', async () => {
    await page.getByRole('button', { name: 'Edit favourites' }).click();
    const box = page.getByRole('dialog');
    await box.getByRole('button', { name: 'Gmail' }).click();
    await box.getByRole('button', { name: 'GitHub' }).click();
    await box.getByLabel('Address').fill('javascript:alert(1)');
    await box.getByRole('button', { name: 'Add', exact: true }).click();
    await box.getByText('not a web address').waitFor();
    await page.keyboard.press('Escape');
    await page.waitForFunction(() => !document.querySelector('dialog')); // Gone from the page, not just hidden.
    const nav = page.getByRole('navigation');
    await nav.getByText('GitHub').dragTo(nav.getByText('Gmail'));
    await until('GitHub first', async () => (await nav.getByRole('link').first().innerText()).includes('GitHub'));
  });
  await step('a due reminder shows on the page and on the badge, and clears when dismissed', async () => {
    await page.evaluate((task) => chrome.storage.local.set({ 'task:r1': task }), {
      ...base('r1'), title: 'Call the bank', listId: null, due: new Date(Date.now() - 6e4 - new Date().getTimezoneOffset() * 6e4).toISOString().slice(0, 16), doneAt: null, reminded: false,
    });
    await page.getByRole('alert').getByText('Call the bank').waitFor();
    await until('badge 1', async () => (await badge()) === '1');
    await shot(page, 'reminder');
    await page.getByRole('alert').getByRole('button', { name: 'Dismiss' }).click();
    await until('badge empty', async () => (await badge()) === '');
  });
  await step('a future reminder sets a browser alarm, so it works with no tab open', async () => {
    const at = new Date(Date.now() + 36e5);
    await page.evaluate((task) => chrome.storage.local.set({ 'task:r2': task }), {
      ...base('r2'), title: 'Later', listId: null, due: new Date(at - at.getTimezoneOffset() * 6e4).toISOString().slice(0, 16), doneAt: null, reminded: false,
    });
    await until('alarm', () => t.worker.evaluate(() => chrome.alarms.get('next')));
  });
  await step('focus timer counts down, survives a reload, stops', async () => {
    await page.getByLabel('Quest', { exact: true }).fill('Write the report');
    await page.getByRole('button', { name: 'Start quest' }).click();
    await page.getByRole('heading', { name: 'What is the next step?' }).waitFor();
    await page.getByRole('button', { name: 'Save open tabs here' }).waitFor();
    await shot(page, 'no-step');
    await page.getByRole('textbox', { name: 'Next step' }).fill('Outline it');
    await page.keyboard.press('Enter');
    await page.getByRole('heading', { name: 'Outline it' }).waitFor();
    await page.getByRole('button', { name: 'Focus 25 min' }).click();
    await page.getByRole('button', { name: /(25:00|24:\d\d)/ }).waitFor();
    await page.reload();
    await page.getByRole('button', { name: /(25:00|24:\d\d)/ }).click();
    await page.getByRole('button', { name: 'Focus 25 min' }).waitFor();
  });
  await step('the editor keeps its quest when another becomes current; deleting a focused quest stops its timer', async () => {
    await page.getByRole('button', { name: 'Focus 25 min' }).click();
    await page.getByRole('button', { name: 'Edit quest' }).click();
    const quest = { ...base('b1'), title: 'Quest B', status: 'active', rank: -99, tabs: [], steps: [], note: '', doneAt: null, resumes: [] };
    await page.evaluate((q) => chrome.storage.local.set({ 'quest:b1': q }), quest);
    await page.getByText('Quest B').first().waitFor();
    await page.getByRole('dialog').getByLabel('Notes').fill('for the report');
    await page.getByRole('dialog').getByRole('button', { name: 'Save' }).click();
    await page.getByRole('dialog').waitFor({ state: 'detached' });
    const all = Object.values(await stored(page));
    assert.equal(all.find((x) => x.title === 'Write the report').note, 'for the report');
    assert.equal(all.find((x) => x.id === 'b1').note, '');
    await page.getByRole('button', { name: 'Write the report' }).click();
    await page.getByRole('button', { name: 'Edit quest' }).click();
    await page.getByRole('dialog').getByRole('button', { name: 'Delete' }).click();
    await until('timer gone', async () => !(await stored(page)).focus);
    await page.getByRole('button', { name: 'Undo' }).last().click();
    await page.getByText('Write the report').first().waitFor();
    await page.evaluate(() => chrome.storage.local.remove('quest:b1'));
    assert.equal(await page.getByRole('button', { name: 'Library' }).count(), 1, 'the page was drawn more than once');
  });
  await step('a fourth quest says which one it moved to waiting', async () => {
    const quest = (id, rank) => ({ ...base(id), title: `Older ${id}`, status: 'active', rank, tabs: [], steps: [], note: '', doneAt: null, resumes: [] });
    await page.evaluate((x) => chrome.storage.local.set(x), { 'quest:p1': quest('p1', 50), 'quest:p2': quest('p2', 60) });
    await page.getByText('Older p2').waitFor();
    await page.getByRole('button', { name: 'New quest' }).click();
    await page.getByLabel('What are you trying to finish?').fill('Number four');
    await page.getByRole('button', { name: 'Start quest' }).click();
    await page.getByText('“Older p2” is now waiting').waitFor();
    await page.evaluate(() => chrome.storage.local.get(null).then((all) => chrome.storage.local.remove(Object.keys(all).filter((k) => k.startsWith('quest:') && all[k].title !== 'Write the report'))));
    await page.getByText('Write the report').first().waitFor();
  });
  await step('bookmark, note, list and task can be made; deleting a list keeps its tasks', async () => {
    await page.getByRole('button', { name: 'Library' }).click();
    const lib = page.getByRole('dialog').first();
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
    await page.keyboard.press('Escape');
  });
  await step('browser bookmarks import once, folders become collections', async () => {
    await t.worker.evaluate(async () => {
      const f = await chrome.bookmarks.create({ title: 'Reading' });
      await chrome.bookmarks.create({ parentId: f.id, title: 'An article', url: 'https://article.example/' });
      await chrome.bookmarks.create({ parentId: f.id, title: 'Script', url: 'javascript:void 0' });
    });
    await page.getByRole('button', { name: 'Settings' }).click();
    await page.getByRole('button', { name: 'Import browser bookmarks' }).click();
    await page.getByText('1 bookmark imported').waitFor();
    await page.getByRole('button', { name: 'Import browser bookmarks' }).click();
    await page.getByText('0 bookmarks imported').waitFor();
    const data = Object.values(await stored(page));
    assert.ok(data.some((x) => x.title === 'Reading') && data.some((x) => x.url === 'https://article.example/'));
    await page.keyboard.press('Escape');
  });
  await step('own photo: saved small, shown after reload, removable; a non-picture is refused', async () => {
    // Half black, half white: the hardest picture to put text on.
    const png = Buffer.from(
      await page.evaluate(async () => {
        const c = new OffscreenCanvas(1600, 900);
        const x = c.getContext('2d');
        x.fillRect(0, 0, 1600, 900);
        x.fillStyle = '#fff';
        for (let i = 0; i < 4; i++) x.fillRect(i * 400, 0, 200, 900);
        return [...new Uint8Array(await (await c.convertToBlob()).arrayBuffer())];
      }),
    );
    await page.getByRole('button', { name: 'Settings' }).click();
    const pick = page.locator('input[accept="image/*"]');
    await pick.setInputFiles({ name: 'x.png', mimeType: 'image/png', buffer: Buffer.from('nope') });
    await page.getByText('not a picture').waitFor();
    await pick.setInputFiles({ name: 'p.png', mimeType: 'image/png', buffer: png });
    await page.getByRole('button', { name: 'Remove photo' }).waitFor();
    await page.reload();
    await page.locator('[style*="blob:"]').waitFor({ state: 'attached' });
    for (const look of ['Day', 'Dusk', 'Night']) {
      await page.getByRole('button', { name: 'Settings' }).click();
      await page.getByText(look, { exact: true }).click();
      await page.keyboard.press('Escape');
      await page.waitForFunction(() => !document.querySelector('dialog'));
      await page.waitForTimeout(400); // the wash is measured from the picture
      await shot(page, `photo-${look}`);
      assert.deepEqual((await lowContrast(page)).bad, [], look);
      const wash = await page.locator('[style*="blob:"] > div').evaluate((el) => Number(el.style.opacity));
      assert.ok(wash < 0.8, `the picture is hidden: ${look} ${wash}`);
    }
    await page.getByRole('button', { name: 'Settings' }).click();
    await page.getByRole('button', { name: 'Remove photo' }).click();
    await page.locator('[style*="blob:"]').waitFor({ state: 'detached' });
    await page.keyboard.press('Escape');
  });
  // Tests cannot open browser menus or the address bar, so these fire the same events the browser would.
  await step('right-click saves a page in the current quest; "tq" finds that quest and resumes it', async () => {
    const url = `${t.site()}/menu`;
    await t.worker.evaluate((u) => chrome.contextMenus.onClicked.dispatch({ menuItemId: 'park-page', pageUrl: u }, { url: u, title: 'From the menu' }), url);
    await page.getByRole('button', { name: 'Resume 1 tab' }).waitFor();
    const found = await t.worker.evaluate(() => new Promise((ok) => chrome.omnibox.onInputChanged.dispatch('report', ok)));
    assert.equal(found.length, 1);
    assert.match(found[0].description, /Write the report/);
    const tab = await t.ctx.newPage();
    await tab.bringToFront();
    await t.worker.evaluate((c) => chrome.omnibox.onInputEntered.dispatch(c, 'currentTab'), found[0].content);
    await tab.waitForURL(url);
    await tab.close();
  });
  await step('weather: asks only after a city is set, reads the answer, keeps it for the next tab', async () => {
    let asked = 0;
    await page.route('https://tabquest.val.run/**', (r) => {
      asked++;
      return r.fulfill({ json: { name: 'Pune', main: { temp: 300.15 }, sys: { country: 'IN' } }, headers: { 'access-control-allow-origin': '*' } });
    });
    await page.getByRole('button', { name: 'Settings' }).click();
    await page.getByLabel('Weather city').fill('Pune');
    await page.keyboard.press('Enter');
    await page.getByText('27°').waitFor();
    await page.reload();
    await page.getByText('27°').waitFor();
    assert.equal(asked, 1);
  });
  await step('extreme content: long words, 12 steps, 40 tasks, 1000 bookmarks', async () => {
    const long = 'Averyveryverylongwordwithoutanyspaces'.repeat(4);
    const items = {};
    for (let i = 0; i < 1000; i++) items[`link:l${i}`] = { ...base(`l${i}`), title: `Site ${i} ${i % 9 ? '' : long}`, url: `https://s${i}.example`, tags: ['t'], collectionId: null, pinned: false };
    for (let i = 0; i < 40; i++) items[`task:t${i}`] = { ...base(`t${i}`), title: `${i} ${long}`, listId: null, due: null, doneAt: null, reminded: false };
    items['quest:q1'] = { ...base('q1'), title: long, status: 'active', rank: -99, tabs: [], note: long, doneAt: null, resumes: [], steps: Array.from({ length: 12 }, (_, i) => ({ id: `s${i}`, text: `${i} ${long}`, done: i < 3 })) };
    await page.evaluate((x) => chrome.storage.local.set(x), items);
    for (const width of [1366, 800]) {
      await page.setViewportSize({ width, height: 768 });
      const over = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
      await shot(page, `extreme-${width}`);
      assert.ok(over <= 0, `${width} wide overflows sideways by ${over}`);
      for (const look of ['day', 'dusk', 'night']) {
        await page.evaluate((s) => (document.documentElement.dataset.scene = s), look);
        await page.waitForTimeout(160);
        assert.deepEqual((await lowContrast(page)).bad, [], `${look} at ${width}`);
      }
    }
    await page.setViewportSize({ width: 1366, height: 768 });
  });
  await step('first paint and time to usable, with those 1000 bookmarks', async () => {
    const cdp = await t.ctx.newCDPSession(page);
    for (const rate of [1, 4]) {
      await cdp.send('Emulation.setCPUThrottlingRate', { rate });
      const paint = [];
      const ready = [];
      for (let i = 0; i < 7; i++) {
        await page.goto(`chrome-extension://${t.id}/index.html`);
        await page.getByRole('heading', { level: 1 }).waitFor();
        ready.push(await page.evaluate(() => performance.now()));
        paint.push(await page.evaluate(() => new Promise((ok) => new PerformanceObserver((l) => l.getEntriesByName('first-contentful-paint').forEach((e) => ok(e.startTime))).observe({ type: 'paint', buffered: true }))));
      }
      const mid = (a) => Math.round(a.sort((x, y) => x - y)[3]);
      console.log(`     CPU ${rate}x slower: first paint ${mid(paint)} ms, usable ${mid(ready)} ms`);
    }
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: 1 });
  });
  await step('an unreadable record is reported and never overwritten', async () => {
    await page.evaluate(() => chrome.storage.local.set({ 'quest:bad': 42 }));
    await page.getByRole('button', { name: 'Settings' }).click();
    await page.getByText('1 saved item cannot be read').waitFor();
    assert.equal((await stored(page))['quest:bad'], 42);
  });
  await step('no errors on any page', async () => assert.deepEqual(t.errors, []));
} finally {
  await t.stop();
}

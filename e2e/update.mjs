// Installs an old TabQuest with v1 data, updates it in place to dist/, and uses the result.
//   TQ_V1_DIST=<folder>  update from a real 1.x build instead of a stub
//   TQ_SHOTS=<folder>    also save screenshots there
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { lowContrast } from './contrast.mjs';
import { setup, stored } from './lib.mjs';

const t = setup();
const { work, extDir, errors, open, shot, step } = t;
const v1Keys = (page) => page.evaluate(() => JSON.stringify(Object.entries(localStorage).filter(([k]) => !k.startsWith('tq2:')).sort()));

const past = (days) => new Date(Date.now() - days * 864e5).toISOString().slice(0, 16);
const v1 = {
  version_info: '1.5.0',
  bookmarkViewMode: 'grid',
  settings: { userName: 'Asha', theme: 'cyber_neon', use12Hour: true, socialProfiles: { github: 'https://github.com/asha' }, bookmarks: [{ url: 'https://a.example', name: 'A' }, { url: 'https://b.example', name: 'B' }] },
  bookmarkManager: { folders: [{ id: 'f1', title: 'Dev', count: 1 }], bookmarks: [{ id: 'k1', title: 'C++ reference', url: 'https://cpp.example', tags: ['docs'], folder: 'f1', starred: true, dateAdded: 5 }] },
  taskFolders: [{ id: 'L1', title: 'Work', count: 1, isDefault: false }],
  tasks: [
    { id: 't1', title: 'Send invoice', reminderDateTime: past(3), folder: 'today', dateAdded: 1, completed: false, originalFolder: 'today', reminderSent: true },
    { id: 't2', title: 'Orphan', reminderDateTime: past(-9), folder: 'gone', dateAdded: 2, completed: false, originalFolder: 'gone', reminderSent: false },
  ],
  notesManager: [{ id: 'n1', heading: 'Plan', content: '# Launch\n\n- call (Ravi)', tags: ['x'], timestamp: '2026-01-02T03:04:05.000Z', starred: true, type: 'markdown' }],
};

try {
  // Before: 1.6.0
  if (process.env.TQ_V1_DIST) fs.cpSync(process.env.TQ_V1_DIST, extDir, { recursive: true });
  else {
    fs.mkdirSync(extDir);
    fs.writeFileSync(path.join(extDir, 'index.html'), '<h1>v1</h1>');
    fs.writeFileSync(path.join(extDir, 'background.js'), '');
    fs.writeFileSync(path.join(extDir, 'manifest.json'), JSON.stringify({ manifest_version: 3, name: 'TabQuest', version: '1.6.0', permissions: ['search'], background: { service_worker: 'background.js' }, chrome_url_overrides: { newtab: 'index.html' } }));
  }
  await t.launch();
  const oldId = t.id;
  let page = await t.ctx.newPage();
  await page.goto(`chrome-extension://${t.id}/index.html`);
  await page.waitForTimeout(500);
  await page.evaluate((v) => Object.entries(v).forEach(([k, x]) => localStorage.setItem(k, typeof x === 'string' ? x : JSON.stringify(x))), v1);
  const before = await v1Keys(page);
  await page.waitForTimeout(500);
  await t.ctx.close();

  t.install();
  await t.launch();

  let other;
  await step('update keeps the id; two tabs opening at once move the data exactly once', async () => {
    assert.equal(t.id, oldId);
    [page, other] = await Promise.all([open(), open()]);
    await page.getByText('Your data is all here').waitFor();
    await other.getByText('Your data is all here').waitFor();
    const data = await stored(page);
    const count = (kind) => Object.keys(data).filter((k) => k.startsWith(`${kind}:`)).length;
    assert.deepEqual([count('link'), count('note'), count('task'), count('dock'), count('collection')], [1, 1, 2, 2, 1]);
    assert.equal(data.settings.name, 'Asha');
    assert.equal(await page.evaluate(() => document.documentElement.dataset.accent), 'pink'); // Cyber Neon
  });
  await step('v1 localStorage is byte-identical', async () => assert.equal(await v1Keys(page), before));
  await step('an overdue task v1 hid is visible', async () => {
    await page.getByText('Send invoice').first().waitFor();
    await shot(page, 'updated');
    const over = await page.evaluate(() => document.documentElement.scrollHeight - innerHeight);
    assert.ok(over <= 0, `the first screen after the update needs ${over}px of scrolling`);
  });
  await step('dismissing the notice closes it in the other tab too', async () => {
    await page.getByRole('button', { name: 'Got it' }).click();
    await other.getByText('Your data is all here').waitFor({ state: 'detached' });
  });
  await step('first quest, from the one question', async () => {
    await page.getByLabel('Quest', { exact: true }).fill('Compare laptops for work');
    await page.getByLabel('Next step').fill('Check battery tests');
    await page.getByRole('button', { name: 'Start quest' }).click();
    await page.getByRole('heading', { name: 'Check battery tests' }).waitFor();
    await other.getByRole('heading', { name: 'Check battery tests' }).waitFor();
  });
  await step('the last step asks what is next instead of finishing the quest', async () => {
    await page.getByLabel('Add a step').fill('Ask IT about budget');
    await page.keyboard.press('Enter');
    await page.getByRole('checkbox', { name: 'Check battery tests' }).click();
    await page.getByRole('heading', { name: 'Ask IT about budget' }).waitFor();
    await page.getByRole('checkbox', { name: 'Ask IT about budget' }).click();
    await page.getByRole('heading', { name: 'All steps done' }).waitFor();
    await shot(page, 'steps-done');
    assert.equal(await page.getByText('Summit reached').count(), 0);
    await page.getByRole('checkbox', { name: 'Ask IT about budget' }).click();
    await page.getByRole('heading', { name: 'Ask IT about budget' }).waitFor();
  });
  await step('save tabs: the current quest is offered, tabs close, resume brings them back once', async () => {
    const [a, b] = [await t.ctx.newPage(), await t.ctx.newPage()];
    await a.goto(`${t.site()}/one`);
    await b.goto(`${t.site()}/two`);
    await page.bringToFront();
    await page.getByRole('button', { name: 'Save open tabs here' }).click();
    assert.equal(await page.getByLabel('Save to').locator('option:checked').innerText(), 'Compare laptops for work');
    await page.getByLabel('Save to').selectOption({ label: 'A new quest' });
    await page.getByLabel('What are you trying to finish?').fill('Read both pages');
    await shot(page, 'park');
    // It moves on while the form is open: the new address must be the one that is saved.
    await b.goto(`${t.site()}/three`);
    await Promise.all([a.waitForEvent('close'), b.waitForEvent('close'), page.getByRole('button', { name: 'Save and close 2 tabs' }).click()]);
    await page.getByText('Saved. Your tabs').waitFor();
    await shot(page, 'home');
    const opened = t.ctx.waitForEvent('page');
    await page.getByRole('button', { name: 'Resume 2 tabs' }).click();
    await page.waitForURL(`${t.site()}/one`);
    await opened;
    const urls = await t.worker.evaluate(async () => (await chrome.tabs.query({})).map((t) => t.pendingUrl || t.url));
    assert.ok(urls.includes(`${t.site()}/three`), urls.join());
    const again = await open();
    await again.getByRole('button', { name: 'Resume 2 tabs' }).click();
    await again.waitForTimeout(500);
    const count = await t.worker.evaluate(async () => (await chrome.tabs.query({})).filter((t) => /\/(one|three)$/.test(t.pendingUrl || t.url)).length);
    assert.equal(count, 2, 'resuming again opened the same pages twice');
    await again.close();
    await page.bringToFront();
  });
  await step('toolbar popup saves the open tab', async () => {
    const popup = t.ctx.waitForEvent('page');
    await page.bringToFront();
    // Playwright cannot see a real toolbar popup. A background tab is the same page, with the website still active.
    await t.worker.evaluate(() => chrome.tabs.create({ url: 'popup.html', active: false }));
    const view = await popup;
    await view.setViewportSize({ width: 380, height: 480 });
    await view.getByLabel('Save to').selectOption({ label: 'A new quest' });
    await view.getByLabel('What are you trying to finish?').fill('From the popup');
    await shot(view, 'popup');
    await Promise.all([page.waitForEvent('close'), view.getByRole('button', { name: 'Save and close tab' }).click()]);
    page = await open();
    await page.getByText('From the popup').first().waitFor();
  });
  await step('search finds "c++" and "(" and never crashes', async () => {
    const box = page.getByRole('combobox', { name: 'Search the web' });
    await page.keyboard.press('/');
    await page.keyboard.type('c++');
    await page.getByRole('option', { name: /C\+\+ reference/ }).waitFor();
    await box.fill('(ravi');
    await page.getByRole('option', { name: /Plan/ }).waitFor();
    const web = page.getByRole('option').filter({ hasText: 'Web' });
    assert.match(await web.first().innerText(), /Search the web for/);
    await shot(page, 'search');
    await box.fill('');
  });
  await step('Q adds a task', async () => {
    await page.getByRole('heading').first().click();
    await page.keyboard.press('q');
    await page.keyboard.type('Buy milk');
    await page.keyboard.press('Enter');
    await page.getByRole('checkbox', { name: 'Buy milk' }).waitFor();
    await page.keyboard.type('Call mum tomorrow 5pm');
    await page.keyboard.press('Enter');
    await page.getByText(/^Call mum: .*5:00/).waitFor();
  });
  await step('library: every section opens, delete can be undone inside the dialog', async () => {
    await page.getByRole('button', { name: 'Library' }).click();
    const lib = page.getByRole('dialog');
    await lib.getByText('C++ reference').waitFor();
    await shot(page, 'bookmarks');
    await lib.getByRole('button', { name: 'Delete', exact: true }).click();
    await lib.getByRole('button', { name: 'Undo' }).click();
    await lib.getByText('C++ reference').waitFor();
    await lib.getByRole('tab', { name: 'Notes' }).click();
    await lib.getByRole('button', { name: 'Plan' }).click();
    await page.getByRole('heading', { name: 'Launch' }).waitFor();
    await shot(page, 'note');
    await page.getByRole('dialog').last().getByRole('button', { name: 'Close' }).click();
    await lib.getByRole('tab', { name: 'Lists' }).click();
    await lib.getByRole('button', { name: /Overdue/ }).waitFor();
    await lib.getByRole('button', { name: 'Buy milk', exact: true }).waitFor();
    await shot(page, 'lists');
    await lib.getByRole('tab', { name: 'Quests' }).click();
    await shot(page, 'quests');
    await page.keyboard.press('Escape');
  });
  await step('settings: scene changes and survives a reload; a backup restores everything', async () => {
    await page.getByRole('button', { name: 'Settings' }).click();
    await page.getByText('Night', { exact: true }).click();
    await page.waitForFunction(() => document.documentElement.dataset.scene === 'night');
    await shot(page, 'settings');
    const name = page.getByLabel('Name', { exact: true });
    await page.evaluate(async () => chrome.storage.local.set({ settings: { ...(await chrome.storage.local.get('settings')).settings, name: 'Changed elsewhere' } }));
    await page.waitForFunction(() => [...document.querySelectorAll('dialog input')].some((x) => x.value === 'Changed elsewhere'));
    await name.focus();
    await name.blur();
    assert.equal((await stored(page)).settings.name, 'Changed elsewhere');
    await name.fill('Asha');
    await name.blur();
    const [file] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Download backup' }).click()]);
    const saved = path.join(work, 'backup.json');
    await file.saveAs(saved);
    const data = await stored(page);
    const keys = Object.keys(data).filter((k) => /^(quest|link|note|task|dock|list|collection):/.test(k));
    await page.evaluate((k) => chrome.storage.local.remove(k), keys);
    await page.locator('input[accept*="json"]').setInputFiles(saved);
    await page.getByText(`${keys.length} items restored`).waitFor();
    const after = await stored(page);
    // updatedAt is stamped on every save.
    for (const k of keys) assert.deepEqual({ ...after[k], updatedAt: 0 }, { ...data[k], updatedAt: 0 });
    await page.reload({ waitUntil: 'commit' });
    await page.waitForFunction(() => document.documentElement.dataset.scene === 'night');
    await page.getByRole('heading', { level: 1 }).waitFor();
    assert.match(await page.evaluate(() => getComputedStyle(document.body).font), /^16px.*National Park/);
  });
  await step('fits from 1280x640 up, no sideways scroll at 800, all text readable where it is drawn', async () => {
    for (const scene of ['day', 'dusk', 'night'])
      for (const [width, height] of [[1280, 640], [1366, 768], [1920, 1080], [800, 700]]) {
        await page.setViewportSize({ width, height });
        await page.evaluate((s) => (document.documentElement.dataset.scene = s), scene);
        await page.waitForTimeout(160); // colour transitions
        const over = await page.evaluate(() => [document.documentElement.scrollWidth - innerWidth, document.documentElement.scrollHeight - innerHeight]);
        await shot(page, `${scene}-${width}`);
        assert.ok(over[0] <= 0, `${width} wide overflows sideways by ${over[0]}`);
        if (width >= 1280) assert.ok(over[1] <= 0, `${width}x${height} needs ${over[1]}px of scrolling`);
        const { checked, bad } = await lowContrast(page);
        assert.ok(checked > 20, `only ${checked} lines of text found`);
        assert.deepEqual(bad, [], `hard to read in ${scene} at ${width}`);
      }
  });
  await step('every colour is readable in every scene', async () => {
    await page.setViewportSize({ width: 1366, height: 768 });
    for (const accent of ['cyan', 'pink', 'rose', 'orange'])
      for (const scene of ['day', 'dusk', 'night']) {
        await page.evaluate(([a, s]) => Object.assign(document.documentElement.dataset, { accent: a, scene: s }), [accent, scene]);
        await page.waitForTimeout(160);
        await shot(page, `colour-${accent}-${scene}`);
        assert.deepEqual((await lowContrast(page)).bad, [], `${accent} in ${scene}`);
      }
  });
  await step('the flag finishes the quest, Undo brings it back', async () => {
    await page.setViewportSize({ width: 1366, height: 768 });
    const title = await page.getByRole('heading', { level: 1 }).innerText();
    await page.getByRole('button', { name: 'Finish quest' }).click();
    await page.getByText('Summit reached').waitFor();
    await page.getByRole('button', { name: 'Undo' }).last().click();
    await page.getByRole('heading', { level: 1, name: title }).waitFor();
  });
  await step('Tab reaches every control; each has a name, a visible focus ring and a pointer', async () => {
    await page.evaluate(() => document.activeElement?.blur());
    const reached = new Set();
    for (let i = 0; i < 80; i++) {
      await page.keyboard.press('Tab');
      const at = await page.evaluate(() => {
        const el = document.activeElement;
        if (!el || el === document.body) return null;
        el.dataset.n ??= String(Math.random());
        const ring = [el, el.closest('form')].some((x) => x && getComputedStyle(x).outlineStyle !== 'none') || getComputedStyle(el).outlineStyle !== 'none';
        const name = el.ariaLabel || el.innerText?.trim() || el.labels?.[0]?.innerText || '';
        return { n: el.dataset.n, ring, name, cursor: getComputedStyle(el).cursor, typing: el.matches('input:not([type=checkbox])'), html: el.outerHTML.slice(0, 120) };
      });
      if (!at || reached.has(at.n)) continue;
      reached.add(at.n);
      assert.ok(at.ring, `no focus ring: ${at.html}`);
      assert.ok(at.name, `no name: ${at.html}`);
      assert.ok(at.typing || at.cursor === 'pointer', `no pointer: ${at.html}`);
    }
    const missed = await page.evaluate(() => [...document.querySelectorAll('a[href], button:enabled, input')].filter((x) => x.checkVisibility() && !x.dataset.n).map((x) => x.outerHTML.slice(0, 120)));
    assert.deepEqual(missed, []);
  });
  await step('restarting the browser keeps everything and moves nothing again', async () => {
    const data = await stored(page);
    await t.ctx.close();
    await t.launch();
    page = await open();
    await page.getByText('From the popup').first().waitFor();
    const { meta } = await stored(page);
    assert.deepEqual(meta, data.meta);
    assert.equal(await v1Keys(page), before);
  });
  await step('no errors on any page', async () => assert.deepEqual(errors, []));
} finally {
  await t.stop();
}

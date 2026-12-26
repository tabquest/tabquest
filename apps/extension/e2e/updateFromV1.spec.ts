// Installs an old TabQuest with 1.x data, updates it in place to dist/, and uses the result.
//   TQ_V1_DIST=<folder>  update from a real 1.x build instead of a stub
//   TQ_SHOTS=<folder>    also save screenshots there
import assert from 'node:assert/strict';
import path from 'node:path';
import { type Page, test } from '@playwright/test';
import { measureContrast } from './support/contrast';
import { ExtensionBrowser, readStorage, takeShot, writeStorage } from './support/extension';
import { installVersion1, leaveV1Data, readV1Storage } from './support/version1';

// Each test carries on from the one before, like a person using the page.
test.describe.configure({ mode: 'serial' });

const SIZES = [
  [1280, 640],
  [1366, 768],
  [1920, 1080],
  [800, 700],
] as const;

/** How the page names a day. */
const DAY_NAME = { weekday: 'long', month: 'long', day: 'numeric' } as const;

const browser = new ExtensionBrowser();
let oldExtensionId: string;
/** The 1.x localStorage just before the update. It must never change after it. */
let v1Storage: string;
let page: Page;
let other: Page;

/** Runs in the page. Marks the focused control as reached and says what a keyboard user gets from it. */
const describeFocused = () => {
  const element = document.activeElement;
  if (!(element instanceof HTMLElement) || element === document.body) return null;
  element.dataset.reached ??= String(Math.random());
  const hasOutline = (target: Element | null) =>
    target !== null && getComputedStyle(target).outlineStyle !== 'none';
  const label = element instanceof HTMLInputElement ? element.labels?.[0]?.innerText : undefined;
  return {
    mark: element.dataset.reached,
    hasRing: hasOutline(element) || hasOutline(element.closest('form')),
    name: element.ariaLabel || element.innerText.trim() || label || '',
    cursor: getComputedStyle(element).cursor,
    isTextField: element.matches('input:not([type=checkbox])'),
    html: element.outerHTML.slice(0, 120),
  };
};

test.beforeAll(async () => {
  installVersion1(browser.extensionDir);
  await browser.launch();
  oldExtensionId = browser.extensionId;
  v1Storage = await leaveV1Data(browser);
  await browser.close();
  browser.installBuild();
  await browser.launch();
});
test.afterAll(() => browser.dispose());

test('update keeps the id; two tabs opening at once move the data exactly once', async () => {
  assert.equal(browser.extensionId, oldExtensionId);
  [page, other] = await Promise.all([browser.openPage(), browser.openPage()]);
  await page.getByText('with all your data').waitFor();
  await other.getByText('with all your data').waitFor();
  const data = await readStorage(page);
  const count = (kind: string) => Object.keys(data).filter((k) => k.startsWith(`${kind}:`)).length;
  assert.deepEqual(
    [count('link'), count('note'), count('task'), count('dock'), count('collection')],
    [1, 1, 2, 2, 1],
  );
  assert.equal(data.settings.name, 'Asha');
  assert.deepEqual([data.settings.look.palette, data.settings.accent], ['violet', 'scene']); // the new default, not their 1.x theme
});

test('v1 localStorage is byte-identical', async () => {
  assert.equal(await readV1Storage(page), v1Storage);
});

test('an overdue task v1 hid is visible', async () => {
  await page.getByText('Send invoice').first().waitFor();
  await takeShot(page, 'updated');
  const over = await page.evaluate(() => document.documentElement.scrollHeight - innerHeight);
  assert.ok(over <= 0, `the first screen after the update needs ${over}px of scrolling`);
});

test('dismissing the notice closes it in the other tab too', async () => {
  await page.getByRole('button', { name: 'Got it' }).click();
  await other.getByText('with all your data').waitFor({ state: 'detached' });
});

test('what is new is marked for people who knew the old version, until they use it', async () => {
  const tasks = page.getByRole('region', { name: 'Tasks' });
  const mark = tasks.getByText('New', { exact: true });
  await mark.waitFor();
  await tasks
    .getByRole('button', { name: /^\w+day, / })
    .first()
    .click();
  await mark.waitFor({ state: 'detached' });
  await tasks.getByRole('button', { name: new Date().toLocaleDateString('en-US', DAY_NAME) }).click();
  await tasks.getByRole('heading', { name: 'Today' }).waitFor();
});

test('first quest, from the one question', async () => {
  await page.getByLabel('Quest', { exact: true }).fill('Compare laptops for work');
  await page.getByLabel('Next step').fill('Check battery tests');
  await page.getByRole('button', { name: 'Start quest' }).click();
  await page.getByRole('heading', { name: 'Check battery tests' }).waitFor();
  await other.getByRole('heading', { name: 'Check battery tests' }).waitFor();
});

test('the last step asks what is next instead of finishing the quest', async () => {
  await page.getByRole('button', { name: /^Steps/ }).click();
  await page.getByLabel('Add a step').fill('Ask IT about budget');
  await page.keyboard.press('Enter');
  await page.getByRole('checkbox', { name: 'Ask IT about budget' }).waitFor();
  await takeShot(page, 'steps-open');
  await page.getByRole('button', { name: /^Steps/ }).click();
  await page.getByRole('button', { name: 'Step done' }).click();
  await page.getByRole('heading', { name: 'Ask IT about budget' }).waitFor();
  await page.getByRole('button', { name: 'Step done' }).click();
  await page.getByRole('heading', { name: 'All steps done' }).waitFor();
  await takeShot(page, 'steps-done');
  assert.equal(await page.getByText('Finished: ').count(), 0);
  // The same step is a point on the climb.
  await page.getByRole('button', { name: 'Ask IT about budget', pressed: true }).click();
  await page.getByRole('heading', { name: 'Ask IT about budget' }).waitFor();
});

test('save tabs: the current quest is offered, tabs close, resume brings them back once', async () => {
  const [a, b] = [await browser.context.newPage(), await browser.context.newPage()];
  await a.goto(browser.siteUrl('one'));
  await b.goto(browser.siteUrl('two'));
  await b.evaluate(() => {
    document.title = 'A long article title '.repeat(15);
  });
  await page.bringToFront();
  await page.getByRole('button', { name: 'Save open tabs here' }).click();
  assert.equal(
    await page.getByLabel('Save to').locator('option:checked').innerText(),
    'Compare laptops for work',
  );
  await page.getByLabel('Save to').selectOption({ label: 'A new quest' });
  await page.getByLabel('What are you trying to finish?').fill('Read both pages');
  assert.ok(
    await page
      .getByRole('dialog')
      .locator('header + div')
      .evaluate((e) => e.scrollWidth <= e.clientWidth),
  );
  await takeShot(page, 'save-tabs');
  // It moves on while the form is open: the new address must be the one that is saved.
  await b.goto(browser.siteUrl('three'));
  await Promise.all([
    a.waitForEvent('close'),
    b.waitForEvent('close'),
    page.getByRole('button', { name: 'Save and close 2 tabs' }).click(),
  ]);
  await page.getByText('Saved. Your tabs').waitFor();
  await takeShot(page, 'home');
  const opened = browser.context.waitForEvent('page');
  await page.getByRole('button', { name: 'Resume 2 tabs' }).click();
  await page.waitForURL(browser.siteUrl('one'));
  await opened;
  const urls = await browser.worker.evaluate(async () =>
    (await chrome.tabs.query({})).map((tab) => tab.pendingUrl || tab.url),
  );
  assert.ok(urls.includes(browser.siteUrl('three')), urls.join());
  const again = await browser.openPage();
  await again.getByRole('button', { name: 'Resume 2 tabs' }).click();
  await again.waitForTimeout(500);
  const count = await browser.worker.evaluate(
    async () =>
      (await chrome.tabs.query({})).filter((tab) => /\/(one|three)$/.test(tab.pendingUrl || tab.url || ''))
        .length,
  );
  assert.equal(count, 2, 'resuming again opened the same pages twice');
  await again.close();
  await page.bringToFront();
});

test('toolbar popup saves the open tab', async () => {
  const popup = browser.context.waitForEvent('page');
  await page.bringToFront();
  // Playwright cannot see a real toolbar popup. A background tab is the same page, with the website still active.
  await browser.worker.evaluate(() => chrome.tabs.create({ url: 'popup.html', active: false }));
  const view = await popup;
  await view.setViewportSize({ width: 380, height: 480 });
  await view.getByLabel('Save to').selectOption({ label: 'A new quest' });
  await view.getByLabel('What are you trying to finish?').fill('From the popup');
  await takeShot(view, 'popup');
  await Promise.all([
    page.waitForEvent('close'),
    view.getByRole('button', { name: 'Save and close tab' }).click(),
  ]);
  page = await browser.openPage();
  await page.getByText('From the popup').first().waitFor();
});

test('search finds "c++" and "(" and never crashes', async () => {
  const box = page.getByRole('combobox', { name: 'Search the web' });
  await page.keyboard.press('/');
  await page.keyboard.type('c++');
  await page.getByRole('option', { name: /C\+\+ reference/ }).waitFor();
  await box.fill('(ravi');
  await page.getByRole('option', { name: /Plan/ }).waitFor();
  const web = page.getByRole('option').filter({ hasText: 'Web' });
  assert.match(await web.first().innerText(), /Search the web for/);
  await takeShot(page, 'search');
  await box.fill('');
});

test('Q adds a task', async () => {
  await page.getByRole('heading', { level: 1 }).click();
  await page.keyboard.press('q');
  await page.keyboard.type('Buy milk');
  await page.keyboard.press('Enter');
  await page.getByRole('checkbox', { name: 'Buy milk' }).waitFor();
  await page.keyboard.type('Call mum tomorrow 5pm');
  await page.keyboard.press('Enter');
  await page.getByText(/^Call mum: .*5:00/).waitFor();
});

test('library: every section opens, delete can be undone inside the dialog', async () => {
  await page.getByRole('button', { name: 'Library' }).click();
  const lib = page.getByRole('dialog');
  await lib.getByText('C++ reference').waitFor();
  await takeShot(page, 'bookmarks');
  await lib.getByRole('button', { name: 'Delete', exact: true }).click();
  await lib.getByRole('button', { name: 'Undo' }).click();
  await lib.getByText('C++ reference').waitFor();
  await lib.getByRole('tab', { name: 'Notes' }).click();
  await lib.getByRole('button', { name: 'Plan' }).click();
  await page.getByRole('heading', { name: 'Launch' }).waitFor();
  await takeShot(page, 'note');
  await page.getByRole('dialog').last().getByRole('button', { name: 'Close' }).click();
  await lib.getByRole('tab', { name: 'Lists' }).click();
  await lib.getByRole('button', { name: /Overdue/ }).waitFor();
  await lib.getByRole('button', { name: 'Buy milk', exact: true }).waitFor();
  await takeShot(page, 'lists');
  await lib.getByRole('tab', { name: 'Quests' }).click();
  await takeShot(page, 'quests');
  await page.keyboard.press('Escape');
});

test('the look survives a reload; a backup restores everything', async () => {
  await page.getByRole('button', { name: 'Customise' }).click();
  await page.getByText('Night', { exact: true }).click();
  await page.waitForFunction(() => document.documentElement.dataset.scene === 'night');
  await page.keyboard.press('Escape');
  await page.getByRole('button', { name: 'Settings' }).click();
  await takeShot(page, 'settings');
  await page.getByRole('tab', { name: 'My links' }).click();
  const name = page.getByLabel('Name', { exact: true });
  const { settings } = await readStorage(page);
  await writeStorage(page, { settings: { ...settings, name: 'Changed elsewhere' } });
  await page.waitForFunction(() =>
    [...document.querySelectorAll<HTMLInputElement>('[role="dialog"] input')].some(
      (field) => field.value === 'Changed elsewhere',
    ),
  );
  await name.focus();
  await name.blur();
  assert.equal((await readStorage(page)).settings.name, 'Changed elsewhere');
  await name.fill('Asha');
  await name.blur();
  await page.getByRole('tab', { name: 'Your data' }).click();
  const [file] = await Promise.all([
    page.waitForEvent('download'),
    page.getByRole('button', { name: 'Download backup' }).click(),
  ]);
  const saved = path.join(browser.workDir, 'backup.json');
  await file.saveAs(saved);
  const data = await readStorage(page);
  const keys = Object.keys(data).filter((k) => /^(quest|link|note|task|dock|list|collection):/.test(k));
  await page.evaluate((k) => chrome.storage.local.remove(k), keys);
  await page.locator('input[accept*="json"]').setInputFiles(saved);
  await page.getByText(`${keys.length} items restored`).waitFor();
  const after = await readStorage(page);
  // updatedAt is stamped on every save.
  for (const k of keys) assert.deepEqual({ ...after[k], updatedAt: 0 }, { ...data[k], updatedAt: 0 });
  await page.reload({ waitUntil: 'commit' });
  await page.waitForFunction(() => document.documentElement.dataset.scene === 'night');
  await page.getByRole('heading', { level: 1 }).waitFor();
  assert.match(await page.evaluate(() => getComputedStyle(document.body).font), /^16px.*Figtree/);
});

test('fits from 1280x640 up, no sideways scroll at 800, all text readable where it is drawn', async () => {
  for (const scene of ['day', 'dusk', 'night'])
    for (const [width, height] of SIZES) {
      await page.setViewportSize({ width, height });
      await page.evaluate((name) => {
        document.documentElement.dataset.scene = name;
      }, scene);
      await page.waitForTimeout(160); // colour transitions
      const [sideways, down] = await page.evaluate(
        () =>
          [
            document.documentElement.scrollWidth - innerWidth,
            document.documentElement.scrollHeight - innerHeight,
          ] as const,
      );
      await takeShot(page, `${scene}-${width}`);
      assert.ok(sideways <= 0, `${width} wide overflows sideways by ${sideways}`);
      if (width >= 1280) assert.ok(down <= 0, `${width}x${height} needs ${down}px of scrolling`);
      const { checked, bad } = await measureContrast(page);
      assert.ok(checked > 20, `only ${checked} lines of text found`);
      assert.deepEqual(bad, [], `hard to read in ${scene} at ${width}`);
    }
});

test('the flag finishes the quest, Undo brings it back', async () => {
  await page.setViewportSize({ width: 1366, height: 768 });
  const title = await page.getByRole('heading', { level: 1 }).innerText();
  await page.getByRole('button', { name: 'Finish quest' }).click();
  await page.getByText('Finished: ').waitFor();
  await page.getByRole('button', { name: 'Undo' }).last().click();
  await page.getByRole('heading', { level: 1, name: title }).waitFor();
});

test('Tab reaches every control; each has a name, a visible focus ring and a pointer', async () => {
  await page.evaluate(() => document.activeElement instanceof HTMLElement && document.activeElement.blur());
  const reached = new Set<string>();
  for (let i = 0; i < 80; i++) {
    await page.keyboard.press('Tab');
    const focused = await page.evaluate(describeFocused);
    if (!focused || reached.has(focused.mark)) continue;
    reached.add(focused.mark);
    assert.ok(focused.hasRing, `no focus ring: ${focused.html}`);
    assert.ok(focused.name, `no name: ${focused.html}`);
    assert.ok(focused.isTextField || focused.cursor === 'pointer', `no pointer: ${focused.html}`);
  }
  const missed = await page.evaluate(() =>
    [...document.querySelectorAll<HTMLElement>('a[href], button:enabled, input')]
      .filter((element) => element.checkVisibility({ visibilityProperty: true }) && !element.dataset.reached)
      .map((element) => element.outerHTML.slice(0, 120)),
  );
  assert.deepEqual(missed, []);
});

test('restarting the browser keeps everything and moves nothing again', async () => {
  const data = await readStorage(page);
  await browser.close();
  await browser.launch();
  page = await browser.openPage();
  await page.getByText('From the popup').first().waitFor();
  const { meta } = await readStorage(page);
  assert.deepEqual(meta, data.meta);
  assert.equal(await readV1Storage(page), v1Storage);
});

test('no errors on any page', async () => {
  assert.deepEqual(browser.errors, []);
});

test('a move that fails is never taken for a new install, and the next tab finishes it', async () => {
  const unlucky = new ExtensionBrowser();
  try {
    installVersion1(unlucky.extensionDir);
    await unlucky.launch();
    const before = await leaveV1Data(unlucky);
    await unlucky.close();
    unlucky.installBuild();
    await unlucky.launch();
    const failing = await unlucky.context.newPage();
    await failing.addInitScript(() => {
      chrome.storage.local.set = () => Promise.reject(new Error('disk is full'));
    });
    await failing.goto(unlucky.newTabUrl());
    await failing.getByText('Your old data is safe').waitFor();
    assert.equal(await failing.getByRole('dialog').count(), 0);
    assert.equal(await readV1Storage(failing), before);
    const next = await unlucky.openPage();
    await next.getByText('with all your data').waitFor();
    assert.equal(await readV1Storage(next), before);
  } finally {
    await unlucky.dispose();
  }
});

test('nearly full 1.x storage moves completely', async () => {
  test.setTimeout(60_000);
  const heavy = new ExtensionBrowser();
  try {
    installVersion1(heavy.extensionDir);
    await heavy.launch();
    const old = await heavy.context.newPage();
    await old.goto(heavy.newTabUrl());
    await old.waitForTimeout(500);
    await old.evaluate(() => {
      const make = (count: number, item: (index: number) => object) =>
        JSON.stringify(Array.from({ length: count }, (_, index) => item(index)));
      const content = 'ünï “note” 日本 '.repeat(180);
      localStorage.setItem(
        'notesManager',
        make(1300, (index) => ({ id: `n${index}`, heading: `N${index}`, content, type: 'note' })),
      );
      localStorage.setItem(
        'bookmarks',
        make(3000, (index) => ({ id: index, title: `B${index}`, url: `https://x${index}.example/` })),
      );
      // 1.x could give several tasks the same id.
      localStorage.setItem(
        'tasks',
        make(1500, (index) => ({ id: 5, title: `T${index}`, folder: 'today' })),
      );
    });
    const before = await readV1Storage(old);
    assert.ok(before.length > 3_500_000, 'the browser allows about 5 million characters');
    // Chrome writes this much to disk a few seconds later. Closing sooner loses it, whatever is installed.
    await old.waitForTimeout(7000);
    await heavy.close();
    heavy.installBuild();
    await heavy.launch();
    const updated = await heavy.openPage();
    assert.equal((await readV1Storage(updated)).length, before.length, 'the browser kept the 1.x storage');
    await updated.getByText('with all your data').waitFor({ timeout: 20_000 });
    const keys = Object.keys(await readStorage(updated));
    const count = (kind: string) => keys.filter((key) => key.startsWith(`${kind}:`)).length;
    assert.deepEqual([count('note'), count('link'), count('task')], [1300, 3000, 1500]);
    assert.equal(await readV1Storage(updated), before);
    assert.deepEqual(heavy.errors, []);
  } finally {
    await heavy.dispose();
  }
});

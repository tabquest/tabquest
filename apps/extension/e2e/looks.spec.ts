// Everything a person can change about the page, and the tour through it.
import assert from 'node:assert/strict';
import { type Page, test } from '@playwright/test';
import { TOUR } from '../src/domain/tour';
import { FONTS } from '../src/storage/records';
import { measureContrast } from './support/contrast';
import { ExtensionBrowser, readStorage, takeShot, writeStorage } from './support/extension';
import { fillPage, setLook } from './support/looks';

test.describe.configure({ mode: 'serial' });

const browser = new ExtensionBrowser();
let page: Page;

const TITLES = TOUR.map((stop) => stop.title);

const assertReadable = async (what: string) => assert.deepEqual((await measureContrast(page)).bad, [], what);

test.beforeAll(async () => {
  browser.installBuild();
  await browser.launch();
  page = await browser.openPage();
  await fillPage(page);
});
test.afterAll(() => browser.dispose());

test('every layout fits every window, and every card can be hidden', async () => {
  for (const layout of ['left', 'right', 'centre'] as const) {
    await setLook(page, { layout });
    for (const [width, height] of [
      [1280, 640],
      [1366, 768],
      [1920, 1080],
      [800, 900],
      [390, 844],
    ] as const) {
      await page.setViewportSize({ width, height });
      await takeShot(page, `layout-${layout}-${width}`);
      const [sideways, down] = await page.evaluate(
        () =>
          [
            document.documentElement.scrollWidth - innerWidth,
            document.documentElement.scrollHeight - innerHeight,
          ] as const,
      );
      assert.ok(sideways <= 0, `${layout} at ${width} overflows sideways by ${sideways}`);
      const timer = await page.getByRole('button', { name: 'Focus 25 min' }).boundingBox();
      const trail = await page.getByRole('list', { name: 'Steps on the climb' }).boundingBox();
      assert.ok(timer && trail && timer.y + timer.height <= trail.y, `controls cover the climb at ${width}`);
      // The big clock takes a row of its own, so the smallest window may scroll a little.
      const mayScroll = width < 1280 || (layout === 'centre' && height < 768);
      if (!mayScroll) assert.ok(down <= 0, `${layout} at ${width}x${height} needs ${down}px of scrolling`);
    }
  }
  await page.setViewportSize({ width: 1366, height: 768 });
  await setLook(
    page,
    { layout: 'left', hidden: ['clock', 'quest', 'tasks', 'favourites'] },
    { showProgress: false },
  );
  await page.getByRole('region', { name: 'Tasks' }).waitFor({ state: 'hidden' });
  await page.getByRole('region', { name: 'Current quest' }).waitFor({ state: 'hidden' });
  await takeShot(page, 'all-hidden');
  assert.equal(await page.locator('time').count(), 0);
  await setLook(page, { hidden: [] }, { showProgress: true });
});

test('every font works and loads only its own file, also one installed on the computer', async () => {
  const bodyFont = () => page.evaluate(() => getComputedStyle(document.body).fontFamily);
  const seen = new Set<string>();
  for (const font of FONTS) {
    await setLook(page, { font, ownFont: 'Comic Sans "MS"; }' });
    const family = await bodyFont();
    seen.add(family);
    const failed = await page.evaluate(
      () => [...document.fonts].filter((face) => face.status === 'error').length,
    );
    assert.equal(failed, 0, font);
    await takeShot(page, `font-${font}`);
  }
  assert.equal(seen.size, FONTS.length, [...seen].join('\n'));
  assert.match(await bodyFont(), /^"Comic Sans MS"/);
  await setLook(page, { font: 'figtree' });
  await page.reload();
  await page.getByRole('heading', { level: 1 }).waitFor();
  const loaded = await page.evaluate(() =>
    [...document.fonts]
      .filter((face) => face.status === 'loaded')
      .map((face) => face.family.replaceAll('"', '')),
  );
  assert.deepEqual([...new Set(loaded)], ['Figtree Variable']);
});

test('Customise changes the page beside it at once, and Reset can be undone', async () => {
  await page.getByRole('button', { name: 'Customise' }).click();
  const panel = page.getByRole('dialog', { name: 'Customise' });
  await panel.getByText('Ember', { exact: true }).click();
  await panel.getByText('Your own', { exact: true }).click();
  await panel.getByLabel('Theme colour').fill('120');
  await page.waitForFunction(() => document.documentElement.style.getPropertyValue('--h') === '120');
  await assertReadable('the panel');
  await panel.getByRole('tab', { name: 'Style' }).click();
  await panel.getByLabel('Clock, titles').selectOption('newsreader');
  await panel.getByText('Sharp', { exact: true }).click();
  await page.waitForFunction(() =>
    /Newsreader/.test(getComputedStyle(document.querySelector('time') ?? document.body).fontFamily),
  );
  await panel.getByRole('tab', { name: 'Page' }).click();
  await panel.getByLabel('Tasks and week').click();
  await page.getByRole('region', { name: 'Tasks' }).waitFor({ state: 'detached' });
  // The page stays usable while the panel is open.
  await page.getByRole('button', { name: 'Add the pricing table' }).click();
  await panel.waitFor();
  const { settings } = await readStorage(page);
  assert.deepEqual(
    [
      settings.look.palette,
      settings.look.hue,
      settings.look.headingFont,
      settings.look.corners,
      settings.look.hidden,
    ],
    ['custom', 120, 'newsreader', 'sharp', ['tasks']],
  );
  await panel.getByRole('button', { name: 'Reset' }).click();
  await page.getByRole('region', { name: 'Tasks' }).waitFor();
  await page.getByRole('button', { name: 'Undo' }).last().click();
  await page.getByRole('region', { name: 'Tasks' }).waitFor({ state: 'detached' });
  await page.keyboard.press('Escape');
});

test('the first frame already has the chosen look', async () => {
  // Nothing from the bundle may run, so only boot.js can set it. That logs errors we asked for.
  const errorsBefore = browser.errors.length;
  await page.route('**/assets/**.js', (route) => route.abort());
  await page.reload({ waitUntil: 'domcontentloaded' });
  const early = await page.evaluate(() => [
    document.documentElement.style.getPropertyValue('--h'),
    document.documentElement.dataset.corners,
  ]);
  assert.deepEqual(early, ['120', 'sharp']);
  await page.unroute('**/assets/**.js');
  browser.errors.length = errorsBefore;
  const { settings } = await readStorage(page);
  const { look: _custom, ...others } = settings;
  await writeStorage(page, { settings: { ...others, scene: 'night' } }); // Settings from before looks existed.
  await page.reload();
  await page.getByRole('region', { name: 'Tasks' }).waitFor();
});

test('the tour shows every stop in order, lit up, then every feature is known', async () => {
  await page.getByRole('button', { name: 'Settings' }).click();
  await page.getByRole('tab', { name: 'Help' }).click();
  await page.getByRole('button', { name: 'Start the tour' }).click();
  const title = page.locator('#tour-title');
  for (const [index, name] of TITLES.entries()) {
    await page.getByRole('dialog', { name, exact: true }).waitFor();
    const stop = TOUR[index];
    if (stop && 'target' in stop) {
      const spot = page.locator('.ring-2');
      await spot.waitFor();
      await page.locator(`[data-tour="${stop.target}"]`).first().waitFor();
    }
    await assertReadable(`tour: ${name}`);
    const box = await page.getByRole('dialog', { name, exact: true }).boundingBox();
    assert.ok(
      box && box.x >= 0 && box.y >= 0 && box.x + box.width <= 1366 && box.y + box.height <= 768,
      name,
    );
    if (index < TITLES.length - 1) await page.keyboard.press('ArrowRight');
  }
  await page.getByRole('button', { name: 'Go to Your day' }).click();
  assert.equal(await title.textContent(), 'Day and year in progress');
  await page.keyboard.press('Escape');
  await title.waitFor({ state: 'detached' });
  await page.getByRole('dialog').waitFor({ state: 'detached' });
});

test('a card keeps what was typed while it is hidden; a tour with nothing to show closes itself', async () => {
  const quickTask = page.getByLabel('Quick task');
  await quickTask.fill('Half a thought');
  await setLook(page, { hidden: ['tasks'] }, { showProgress: false });
  await quickTask.waitFor({ state: 'hidden' });
  await page.getByRole('button', { name: 'Settings' }).click();
  await page.getByRole('tab', { name: 'Help' }).click();
  await page.getByRole('button', { name: 'Your day' }).click();
  await page.getByText('Those cards are hidden').waitFor();
  await page.locator('#home:not([inert])').waitFor();
  await setLook(page, { hidden: [] }, { showProgress: true });
  assert.equal(await quickTask.inputValue(), 'Half a thought');
  await quickTask.fill('');
});

test('switching tabs right after moving a slider keeps the change', async () => {
  await setLook(page, { palette: 'custom', hue: 10 });
  await page.getByRole('button', { name: 'Customise' }).click();
  await page.locator('[data-slot=slider]').first().waitFor();
  await page.evaluate(() => {
    const slider = document.querySelector<HTMLInputElement>('[data-slot=slider]');
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')?.set?.call(slider, '200');
    slider?.dispatchEvent(new Event('input', { bubbles: true }));
    const tabs = [...document.querySelectorAll('[role=tab]')];
    const style = tabs.find((tab) => tab.textContent === 'Style');
    style?.dispatchEvent(new MouseEvent('mousedown', { bubbles: true, button: 0 }));
  });
  await page.getByRole('tab', { name: 'Style', selected: true }).waitFor();
  await page.waitForTimeout(400);
  assert.equal((await readStorage(page)).settings.look.hue, 200);
  await page.keyboard.press('Escape');
  await page.getByRole('dialog').waitFor({ state: 'detached' });
  await setLook(page, { palette: 'alpine' });
});

test('Enter twice at once adds one task', async () => {
  await page.getByLabel('Quick task').fill('Only once');
  await page.evaluate(() => {
    const form = document.querySelector<HTMLFormElement>('form[data-tour=task]');
    form?.requestSubmit();
    form?.requestSubmit();
  });
  await page.getByRole('checkbox', { name: 'Only once' }).waitFor();
  await page.waitForTimeout(200);
  const saved = Object.values(await readStorage(page)).filter((item) => item?.title === 'Only once');
  assert.equal(saved.length, 1);
});

test('someone updating sees "What\'s new" with only the new parts, once', async () => {
  const { meta } = await readStorage(page);
  const { features: _known, ...others } = meta;
  await writeStorage(page, {
    meta: { ...others, migration: { ...meta.migration, fromV1: true, seen: true } },
  });
  await page.reload();
  await page.getByRole('button', { name: "What's new" }).click();
  await page.getByRole('dialog', { name: 'The climb' }).waitFor();
  await page.getByText(`1 of ${TOUR.filter((stop) => 'isNew' in stop).length}`).waitFor();
  await page.keyboard.press('Escape');
  await page.getByRole('button', { name: "What's new" }).waitFor({ state: 'detached' });
});

test('no errors on any page', async () => {
  assert.deepEqual(browser.errors, []);
});

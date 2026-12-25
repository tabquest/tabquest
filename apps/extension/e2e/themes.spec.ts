// Every colour a person can choose, in every light: is all the text still readable?
import assert from 'node:assert/strict';
import { type Page, test } from '@playwright/test';
import { ACCENTS, type Look, PALETTES, type Settings } from '../src/storage/records';
import { measureContrast } from './support/contrast';
import { ExtensionBrowser, takeShot } from './support/extension';
import { fillPage, setLook } from './support/looks';

test.describe.configure({ mode: 'serial', timeout: 90_000 });

const browser = new ExtensionBrowser();
let page: Page;

const SCENES = ['day', 'dusk', 'night'] as const;

/** Tries a list of looks and reports every one that is hard to read, not only the first. */
const findUnreadable = async (looks: { name: string; look: Partial<Look>; others: Partial<Settings> }[]) => {
  const bad: string[] = [];
  for (const { name, look, others } of looks) {
    await setLook(page, look, others);
    await takeShot(page, `look-${name}`);
    bad.push(...(await measureContrast(page)).bad.map((line) => `${name}: ${line}`));
  }
  return bad;
};
test.beforeAll(async () => {
  browser.installBuild();
  await browser.launch();
  page = await browser.openPage();
  await fillPage(page);
});
test.afterAll(() => browser.dispose());

test('every theme is readable in every light, with the thinnest glass', async () => {
  const looks = PALETTES.flatMap((palette) =>
    SCENES.map((scene) => ({
      name: `${palette}-${scene}`,
      look: { palette, glass: 'clear' as const },
      others: { scene },
    })),
  );
  assert.deepEqual(await findUnreadable(looks), []);
});

test('every accent and any custom colour is readable in every light', async () => {
  const accents = SCENES.flatMap((scene) =>
    ACCENTS.map((accent) => ({
      name: `accent-${accent}-${scene}`,
      look: { palette: 'alpine' as const },
      others: { scene, accent },
    })),
  );
  const hues = SCENES.flatMap((scene) =>
    [0, 60, 110, 150, 270, 320].map((hue) => ({
      name: `hue-${hue}-${scene}`,
      look: { palette: 'custom' as const, hue, accentHue: hue },
      others: { scene, accent: 'custom' as const },
    })),
  );
  assert.deepEqual(await findUnreadable([...accents, ...hues]), []);
});

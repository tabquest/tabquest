import type { Page } from '@playwright/test';
import { DEFAULT_SETTINGS, type Look, type Settings } from '../../src/storage/records';
import { readStorage, writeStorage } from './extension';
import { localTimeIn, makeQuest, makeTask } from './records';

/** Leaves the welcome and fills the page, so every colour has something to be used on. */
export const fillPage = async (page: Page): Promise<void> => {
  await page.getByRole('button', { name: 'Skip' }).click();
  const steps = ['Collect the numbers', 'Agree the scope', 'Add the pricing table', 'Send it'];
  await writeStorage(page, {
    'quest:a': makeQuest('a', {
      title: 'Client proposal',
      steps: steps.map((text, index) => ({ id: `s${index}`, text, done: index === 0 })),
    }),
    'quest:b': makeQuest('b', { title: 'Plan the trip', rank: 5 }),
    'task:t': makeTask('t', { title: 'Call the bank', due: localTimeIn(-1), reminded: true }),
  });
  await page.getByRole('heading', { name: 'Agree the scope' }).waitFor();
};

/** Changes the look through storage, as another tab would, and waits until it is drawn. */
export const setLook = async (
  page: Page,
  look: Partial<Look>,
  others: Partial<Settings> = {},
): Promise<void> => {
  const { settings = DEFAULT_SETTINGS } = await readStorage(page);
  await writeStorage(page, {
    settings: { ...settings, ...others, look: { ...settings.look, ...look } },
  });
  await page.waitForTimeout(180); // colour transitions
};

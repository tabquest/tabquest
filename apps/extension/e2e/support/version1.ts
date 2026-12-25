import fs from 'node:fs';
import path from 'node:path';
import type { Page } from '@playwright/test';
import type { ExtensionBrowser } from './extension';

const daysAgo = (days: number) => new Date(Date.now() - days * 86_400_000).toISOString().slice(0, 16);

/** What 1.x keeps in localStorage, with one overdue task and one from a deleted list. 1.x showed neither. */
export const V1_DATA: Record<string, unknown> = {
  version_info: '1.5.0',
  bookmarkViewMode: 'grid',
  settings: {
    userName: 'Asha',
    theme: 'cyber_neon',
    use12Hour: true,
    socialProfiles: { github: 'https://github.com/asha' },
    bookmarks: [
      { url: 'https://a.example', name: 'A' },
      { url: 'https://b.example', name: 'B' },
    ],
  },
  bookmarkManager: {
    folders: [{ id: 'f1', title: 'Dev', count: 1 }],
    bookmarks: [
      {
        id: 'k1',
        title: 'C++ reference',
        url: 'https://cpp.example',
        tags: ['docs'],
        folder: 'f1',
        starred: true,
        dateAdded: 5,
      },
    ],
  },
  taskFolders: [{ id: 'L1', title: 'Work', count: 1, isDefault: false }],
  tasks: [
    {
      id: 't1',
      title: 'Send invoice',
      reminderDateTime: daysAgo(3),
      folder: 'today',
      dateAdded: 1,
      completed: false,
      originalFolder: 'today',
      reminderSent: true,
    },
    {
      id: 't2',
      title: 'Orphan',
      reminderDateTime: daysAgo(-9),
      folder: 'gone',
      dateAdded: 2,
      completed: false,
      originalFolder: 'gone',
      reminderSent: false,
    },
  ],
  notesManager: [
    {
      id: 'n1',
      heading: 'Plan',
      content: '# Launch\n\n- call (Ravi)',
      tags: ['x'],
      timestamp: '2026-01-02T03:04:05.000Z',
      starred: true,
      type: 'markdown',
    },
  ],
};

const STUB_MANIFEST = {
  manifest_version: 3,
  name: 'TabQuest',
  version: '1.6.0',
  permissions: ['search'],
  background: { service_worker: 'background.js' },
  chrome_url_overrides: { newtab: 'index.html' },
};

/** TQ_V1_DIST=<folder> uses a real 1.x build instead of a stub. */
export const installVersion1 = (extensionDir: string): void => {
  if (process.env.TQ_V1_DIST) {
    fs.cpSync(process.env.TQ_V1_DIST, extensionDir, { recursive: true });
    return;
  }
  fs.mkdirSync(extensionDir);
  fs.writeFileSync(path.join(extensionDir, 'index.html'), '<h1>v1</h1>');
  fs.writeFileSync(path.join(extensionDir, 'background.js'), '');
  fs.writeFileSync(path.join(extensionDir, 'manifest.json'), JSON.stringify(STUB_MANIFEST));
};

/** Every localStorage key 2.x does not own, as one text to compare. */
export const readV1Storage = (page: Page): Promise<string> =>
  page.evaluate(() =>
    JSON.stringify(
      Object.entries(localStorage)
        .filter(([key]) => !key.startsWith('tq2:'))
        .sort(),
    ),
  );

/** Uses 1.x for a moment, so it leaves real data behind. Returns what it stored. */
export const leaveV1Data = async (browser: ExtensionBrowser): Promise<string> => {
  const page = await browser.context.newPage();
  await page.goto(browser.newTabUrl());
  await page.waitForTimeout(500);
  await page.evaluate((data) => {
    // A real build has already noted its own version.
    for (const [key, value] of Object.entries(data))
      if (key !== 'version_info' || !localStorage.getItem(key))
        localStorage.setItem(key, typeof value === 'string' ? value : JSON.stringify(value));
  }, V1_DATA);
  const stored = await readV1Storage(page);
  await page.waitForTimeout(500);
  return stored;
};

import fs from 'node:fs';
import { expect, it } from 'vitest';
import { sceneAt } from '@/features/appearance/look';

/** Runs public/boot.js as a page would, at the given hour. */
const bootSceneAt = (hour: number): string | undefined => {
  const dataset: { scene?: string } = {};
  const run = new Function(
    'localStorage',
    'Date',
    'document',
    fs.readFileSync(new URL('../../public/boot.js', import.meta.url), 'utf8'),
  );
  class FixedDate {
    getHours = () => hour;
  }
  run({ getItem: () => null }, FixedDate, { documentElement: { dataset, style: {} } });
  return dataset.scene;
};

it('boot.js picks the same scene as the page at every hour, so the first paint never flashes', () => {
  for (let hour = 0; hour < 24; hour++) expect(bootSceneAt(hour), `${hour}:00`).toBe(sceneAt(hour));
});

import { expect, test } from 'vitest';
import { washNeeded } from '@/features/appearance/photoWash';

const [white, black, card, ink] = [
  [255, 255, 255],
  [0, 0, 0],
  [27, 20, 64],
  [243, 240, 255],
] as const;

test('a dark picture gets the thinnest wash, a bright one more, never full cover for no reason', () => {
  expect(washNeeded([black], card, ink)).toBe(0.35);
  const bright = washNeeded([black, white], card, ink);
  expect(bright).toBeGreaterThan(0.5);
  expect(bright).toBeLessThan(0.8);
});

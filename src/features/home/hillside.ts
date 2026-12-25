import type { Step } from '@/storage/records';

/** Where the path ends and the flag stands. */
export const SUMMIT = 0.93;
const PATH_START = 0.09;
const PATH_LENGTH = 0.8;

/** Height of the hillside at `x`, both as a share of its box. It climbs to the summit on the right. */
const slope = (x: number): number => 0.9 - 0.72 * x ** 1.35 - 0.05 * Math.sin(x * 9);

const SAMPLES = Array.from({ length: 61 }, (_, index) => index / 60);

/** SVG points along the hillside, from the left edge to `end`. */
export const hillPoints = (end: number): string =>
  [...SAMPLES.filter((x) => x < end), end].map((x) => `${x * 100},${slope(x) * 100}`).join(' ');

export const positionAt = (x: number) => ({ left: `${x * 100}%`, top: `${slope(x) * 100}%` });

/** Spreads `count` points evenly along the path. */
export const pointOnPath = (index: number, count: number): number =>
  PATH_START + (index * PATH_LENGTH) / count;

/** How many steps fit in a window this wide. */
export const stepRoom = (windowWidth: number): number => {
  if (windowWidth < 900) return 2;
  if (windowWidth < 1200) return 3;
  return windowWidth < 1700 ? 4 : 6;
};

/** Steps that fit, always with the current one in view and one done step before it. */
export const visibleSteps = (steps: Step[], room: number): { from: number; shown: Step[] } => {
  const firstOpen = steps.findIndex((step) => !step.done);
  const current = firstOpen < 0 ? steps.length - 1 : firstOpen;
  const from = Math.max(0, Math.min(current - 1, steps.length - room));
  return { from, shown: steps.slice(from, from + room) };
};

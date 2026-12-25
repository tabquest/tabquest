import { useSyncExternalStore } from 'react';
import type { Step } from '@/storage/records';

/** Where the path ends and the flag stands, as a share of the card's width. */
export const SUMMIT = 0.925;
const PATH_START = 0.11;
const PATH_LENGTH = 0.74;

/** Height of the path at `x`, both as a share of the card. Flat under the text, then steep on the right. */
const slope = (x: number): number => {
  const climb = Math.min(1, Math.max(0, (x - 0.42) / 0.52));
  return 0.77 - 0.05 * x - 0.4 * climb ** 1.6 - 0.012 * Math.sin(x * 17);
};

const SAMPLES = Array.from({ length: 61 }, (_, index) => index / 60);

/** SVG points along the path, from the left edge to `end`. */
export const pathPoints = (end: number): string =>
  [...SAMPLES.filter((x) => x < end), end].map((x) => `${x * 100},${slope(x) * 100}`).join(' ');

export const positionAt = (x: number) => ({ left: `${x * 100}%`, top: `${slope(x) * 100}%` });

/** From here a label has to move to the right, or the path would run through it. */
export const isSteep = (x: number): boolean => x > 0.5;

/** Spreads `count` points evenly along the path. */
export const pointOnPath = (index: number, count: number): number =>
  PATH_START + (index * PATH_LENGTH) / Math.max(1, count - 1);

const watchWidth = (onChange: () => void) => {
  addEventListener('resize', onChange);
  return () => removeEventListener('resize', onChange);
};

/** How many steps fit beside each other. */
const stepRoom = (): number => {
  if (innerWidth < 640) return 2;
  return innerWidth < 1200 ? 3 : 4;
};
export const useStepRoom = (): number => useSyncExternalStore(watchWidth, stepRoom);

/** Steps that fit, always with the current one in view and one done step before it. */
export const visibleSteps = (steps: Step[], room: number): Step[] => {
  const firstOpen = steps.findIndex((step) => !step.done);
  const current = firstOpen < 0 ? steps.length - 1 : firstOpen;
  const from = Math.max(0, Math.min(current - 1, steps.length - room));
  return steps.slice(from, from + room);
};

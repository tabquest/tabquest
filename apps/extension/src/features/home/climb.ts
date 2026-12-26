import { useSyncExternalStore } from 'react';
import type { Step } from '@/storage/records';

/** Where the path ends and the flag stands, as a share of the card's width. */
export const SUMMIT = 0.91;
const PATH_START = 0.11;
const PATH_LENGTH = 0.66;

/** The top third is sky. Leave room below the trail for two lines of text at its lowest point. */
const slope = (x: number): number =>
  0.59 - 0.32 * x ** 2 - 0.024 * Math.sin(14 * x) + Math.max(0, x - SUMMIT) * 2.2;

const SAMPLES = Array.from({ length: 61 }, (_, index) => index / 60);

/** SVG points along the path, from the left edge to `end`. */
export const pathPoints = (end: number): string =>
  [...SAMPLES.filter((x) => x < end), end].map((x) => `${x * 100},${slope(x) * 100}`).join(' ');

export const positionAt = (x: number) => ({ left: `${x * 100}%`, top: `${slope(x) * 100}%` });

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

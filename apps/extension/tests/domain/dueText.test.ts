import { expect, it } from 'vitest';
import { parseDueText } from '@/domain/dueText';

const now = new Date(2026, 11, 23, 14, 30); // a Wednesday

it.each([
  ['Call mum tomorrow 5pm', 'Call mum', '2026-12-24T17:00'],
  ['call  mum 5pm tomorrow ', 'call mum', '2026-12-24T17:00'],
  ['Stand-up at 9:05', 'Stand-up', '2026-12-24T09:05'],
  ['Stand-up 16:00', 'Stand-up', '2026-12-23T16:00'],
  ['Pay rent on Friday', 'Pay rent', '2026-12-25'],
  ['Gym wednesday 7 am', 'Gym', '2026-12-30T07:00'],
  ['Lunch today 12pm', 'Lunch', '2026-12-23T12:00'],
  ['Sleep 12am', 'Sleep', '2026-12-24T00:00'],
])('reads the date in "%s"', (typed, title, due) => expect(parseDueText(typed, now)).toEqual({ title, due }));

it.each([
  'Buy eggs 12',
  'tomorrow',
  '5pm',
  'Read chapter 5',
  'Call mum 25:00',
  'Call mum 13pm',
  'Watch monday night football',
  'Yesterday',
  '',
])('leaves "%s" alone', (typed) => expect(parseDueText(typed, now)).toEqual({ title: typed, due: null }));

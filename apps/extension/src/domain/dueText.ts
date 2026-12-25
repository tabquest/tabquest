import { toLocalDate, toLocalDateTime } from './dates';

const WEEKDAYS = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
const DAY = `today|tomorrow|(?:on )?(?:${WEEKDAYS.join('|')})`;
// A bare number is not a time: "buy eggs 12" stays as it is.
const time = (n: 1 | 2) =>
  `(?:at )?(?:(?<hour12_${n}>\\d{1,2})(?::(?<minute12_${n}>[0-5]\\d))? ?(?<half_${n}>am|pm)|(?<hour24_${n}>[01]?\\d|2[0-3]):(?<minute24_${n}>[0-5]\\d))`;
/** Either order works: "tomorrow 5pm" and "5pm tomorrow". */
const DUE_AT_END = new RegExp(
  `^(?<title>.*?\\S) (?:(?<day_1>${DAY})(?: ${time(1)})?|${time(2)}(?: (?<day_2>${DAY}))?)$`,
  'i',
);

interface ClockTime {
  hour: number;
  minute: number;
}

/** `undefined` when no time was typed, `null` when it is not a real one, such as 13pm. */
const readClockTime = (part: (name: string) => string | undefined): ClockTime | null | undefined => {
  const hour24 = part('hour24');
  if (hour24) return { hour: Number(hour24), minute: Number(part('minute24')) };
  const hour12 = Number(part('hour12') ?? Number.NaN);
  if (Number.isNaN(hour12)) return undefined;
  if (hour12 < 1 || hour12 > 12) return null;
  const afternoon = part('half')?.toLowerCase() === 'pm';
  return { hour: (hour12 % 12) + (afternoon ? 12 : 0), minute: Number(part('minute12') ?? 0) };
};

const daysUntil = (day: string, now: Date): number => {
  if (day === 'tomorrow') return 1;
  const weekday = WEEKDAYS.indexOf(day);
  return weekday < 0 ? 0 : (weekday - now.getDay() + 7) % 7 || 7;
};

export interface ParsedTask {
  title: string;
  due: string | null;
}

/**
 * "Call mum tomorrow 5pm" becomes the title "Call mum" and a due time. English only, end of text only.
 * `pickedDay` (YYYY-MM-DD) is used when only a time was typed.
 */
export const parseDueText = (typed: string, now = new Date(), pickedDay?: string | null): ParsedTask => {
  const asTyped = { title: typed.trim(), due: null };
  const groups = DUE_AT_END.exec(typed.trim().replace(/\s+/g, ' '))?.groups;
  if (!groups?.title) return asTyped;
  const part = (name: string) => groups[`${name}_1`] ?? groups[`${name}_2`];

  const clock = readClockTime(part);
  if (clock === null) return asTyped;
  const day = (part('day') ?? '').toLowerCase().replace('on ', '');
  // Built on its own day from the start: moving a finished time to another day can shift it by an hour
  // when the clocks change.
  const dueOn = (date: Date, daysLater = 0) =>
    new Date(
      date.getFullYear(),
      date.getMonth(),
      date.getDate() + daysLater,
      clock?.hour ?? 0,
      clock?.minute ?? 0,
    );
  const picked = pickedDay?.slice(0, 10);
  if (clock && !day && picked && picked !== toLocalDate(now))
    return { title: groups.title, due: toLocalDateTime(dueOn(new Date(`${picked}T12:00`))) };
  // No day and already past that time today, so it means tomorrow.
  const isPast = !day && dueOn(now) <= now;
  const due = dueOn(now, isPast ? 1 : daysUntil(day, now));
  return { title: groups.title, due: clock ? toLocalDateTime(due) : toLocalDate(due) };
};

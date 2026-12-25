import { localStamp } from './tasks';

const DAYS = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
const DAY = `today|tomorrow|(?:on )?(?:${DAYS.join('|')})`;
// A bare number is not a time: "buy eggs 12" stays as it is.
const TIME = '(?:at )?(?:(\\d{1,2})(?::([0-5]\\d))? ?(am|pm)|([01]?\\d|2[0-3]):([0-5]\\d))';
const END = new RegExp(`^(.*?\\S) (?:(${DAY})(?: ${TIME})?|${TIME}(?: (${DAY}))?)$`, 'i');

/** "Call mum tomorrow 5pm" becomes the title "Call mum" and a due time. English only, end of text only. */
export const parseWhen = (typed: string, now = new Date()): { title: string; due: string | null } => {
  const text = typed.trim().replace(/\s+/g, ' ');
  const m = END.exec(text);
  const plain = { title: typed.trim(), due: null };
  if (!m) return plain;
  const word = (m[2] ?? m[13] ?? '').toLowerCase().replace('on ', '');
  const [h12, min12, half, h24, min24] = m[3] || m[6] ? m.slice(3, 8) : m.slice(8, 13);
  let hour: number | null = null;
  if (h12) {
    if (+h12 < 1 || +h12 > 12) return plain;
    hour = (+h12 % 12) + (half!.toLowerCase() === 'pm' ? 12 : 0);
  } else if (h24) hour = +h24;
  const at = new Date(now.getFullYear(), now.getMonth(), now.getDate(), hour ?? 0, +(min12 ?? min24 ?? 0));
  const weekday = DAYS.indexOf(word);
  if (word === 'tomorrow') at.setDate(at.getDate() + 1);
  else if (weekday >= 0) at.setDate(at.getDate() + ((weekday - at.getDay() + 7) % 7 || 7));
  else if (!word && at <= now) at.setDate(at.getDate() + 1); // Past that time today, so it means tomorrow.
  const stamp = localStamp(at.getTime());
  return { title: m[1]!, due: hour === null ? stamp.slice(0, 10) : stamp };
};

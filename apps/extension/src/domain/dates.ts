const pad = (value: number) => String(value).padStart(2, '0');

/** YYYY-MM-DD in local time. */
export const toLocalDate = (date: Date): string =>
  `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;

/** YYYY-MM-DDTHH:mm in local time. */
export const toLocalDateTime = (date: Date): string =>
  `${toLocalDate(date)}T${pad(date.getHours())}:${pad(date.getMinutes())}`;

/** 00:00 local time, `offset` days from `now`. */
export const startOfDay = (now: Date, offset = 0): number =>
  new Date(now.getFullYear(), now.getMonth(), now.getDate() + offset).getTime();

/** Monday, 00:00 local time. */
export const startOfWeek = (now = new Date()): number => startOfDay(now, -((now.getDay() + 6) % 7));

/** Whether `day`, YYYY-MM-DD, is in the same Monday to Sunday week as `now`. */
export const isThisWeek = (day: string, now: Date): boolean => {
  const monday = new Date(startOfWeek(now));
  return day >= toLocalDate(monday) && day < toLocalDate(new Date(startOfDay(monday, 7)));
};

/** The weekday of `day`, YYYY-MM-DD, in the person's language. */
export const nameDay = (day: string): string =>
  new Date(`${day}T12:00`).toLocaleDateString([], { weekday: 'long' });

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

import { describe, expect, it } from 'vitest';
import { isThisWeek, startOfWeek } from '@/domain/dates';

describe('dates', () => {
  it('the week starts on Monday', () => {
    expect(new Date(startOfWeek(new Date(2026, 11, 27, 9))).getDate()).toBe(21); // a Sunday
    expect(new Date(startOfWeek(new Date(2026, 11, 28, 0))).getDate()).toBe(28); // a Monday
  });
  it('a day picked on Sunday is no longer this week on Monday', () => {
    expect(isThisWeek('2026-12-25', new Date(2026, 11, 27, 23, 59))).toBe(true);
    expect(isThisWeek('2026-12-25', new Date(2026, 11, 28, 0, 1))).toBe(false);
  });
});

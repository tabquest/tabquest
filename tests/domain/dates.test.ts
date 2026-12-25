import { describe, expect, it } from 'vitest';
import { startOfWeek } from '@/domain/dates';

describe('dates', () => {
  it('the week starts on Monday', () => {
    expect(new Date(startOfWeek(new Date(2026, 11, 27, 9))).getDate()).toBe(21); // a Sunday
    expect(new Date(startOfWeek(new Date(2026, 11, 28, 0))).getDate()).toBe(28); // a Monday
  });
});

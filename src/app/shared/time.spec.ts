import { describe, expect, it } from 'vitest';
import { defaultObservationTime, nextMorning } from './time';

describe('time helpers', () => {
  it('defaults to 22:00 during the day', () => {
    expect(defaultObservationTime(new Date(2026, 11, 14, 15, 30))).toBe('2026-12-14T22:00');
  });
  it('defaults to the next full hour at night', () => {
    expect(defaultObservationTime(new Date(2026, 11, 14, 23, 10))).toBe('2026-12-15T00:00');
  });
  it('expires an evening check-in the next morning at 06:00', () => {
    expect(nextMorning(new Date(2026, 11, 14, 21, 0))).toEqual(new Date(2026, 11, 15, 6, 0));
  });
  it('expires a check-in made after midnight the same morning', () => {
    expect(nextMorning(new Date(2026, 11, 15, 2, 0))).toEqual(new Date(2026, 11, 15, 6, 0));
  });
});

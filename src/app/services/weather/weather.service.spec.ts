import { describe, expect, it } from 'vitest';
import { pickHourlyValue } from './weather.service';

describe('pickHourlyValue', () => {
  const base = Date.UTC(2026, 11, 14, 18) / 1000;
  const times = [base, base + 3600, base + 7200];
  const values = [10, 55, null];

  it('picks the closest hour', () => expect(pickHourlyValue(times, values, new Date((base + 3500) * 1000))).toBe(55));
  it('returns null when the forecast has no value for that hour', () =>
    expect(pickHourlyValue(times, values, new Date((base + 7200) * 1000))).toBeNull());
  it('returns null when the time is outside the forecast', () =>
    expect(pickHourlyValue(times, values, new Date((base + 6 * 3600) * 1000))).toBeNull());
});

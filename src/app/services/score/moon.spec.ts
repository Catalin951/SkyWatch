import { describe, expect, it } from 'vitest';
import { moonAt } from './moon';

describe('moonAt', () => {
  it('ignores the moon while it is below the horizon', () => {
    for (let hour = 0; hour < 48; hour += 3) {
      const moon = moonAt(new Date(Date.UTC(2026, 11, 14, hour)), 44.43, 26.1);
      expect(moon.illumination).toBeGreaterThanOrEqual(0);
      expect(moon.illumination).toBeLessThanOrEqual(1);
      expect(moon.effectiveIllumination).toBe(moon.altitude > 0 ? moon.illumination : 0);
    }
  });
});
